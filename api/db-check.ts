
import { supabase } from "../src/config/supabase.js";

export async function GET(_request: Request): Promise<Response> {
  try {
    const { data, error } = await supabase
      .from("platform_profiles")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Supabase connection error:", error.message);

      return Response.json(
        { status: "error", message: "Database connection failed" },
        { status: 500 }
      );
    }

    return Response.json({
      status: "ok",
      message: "Supabase connected successfully",
      database: "reachable",
      recordsFound: data.length
    });
  } catch (error) {
    console.error("Database check failed:", error);

    return Response.json(
      { status: "error", message: "Database connection failed" },
      { status: 500 }
    );
  }
}
