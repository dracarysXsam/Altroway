import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is super admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (profile?.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const jobId = params.id;

    // Update job
    const { data, error } = await supabase
      .from("jobs")
      .update({
        ...body,
        updated_at: new Date().toISOString()
      })
      .eq("id", jobId)
      .select();

    if (error) {
      console.error("Error updating job:", error);
      return NextResponse.json({ error: "Failed to update job" }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error in job update API:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is super admin
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (profile?.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const jobId = params.id;

    // Delete job applications first
    const { error: applicationsError } = await supabase
      .from("job_applications")
      .delete()
      .eq("job_id", jobId);

    if (applicationsError) {
      console.error("Error deleting job applications:", applicationsError);
    }

    // Delete saved jobs
    const { error: savedJobsError } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("job_id", jobId);

    if (savedJobsError) {
      console.error("Error deleting saved jobs:", savedJobsError);
    }

    // Delete the job
    const { error: jobError } = await supabase
      .from("jobs")
      .delete()
      .eq("id", jobId);

    if (jobError) {
      console.error("Error deleting job:", jobError);
      return NextResponse.json({ error: "Failed to delete job" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in job delete API:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}