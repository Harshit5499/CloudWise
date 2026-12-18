import { connection } from "next/server";
import { neon } from "@neondatabase/serverless";

export async function GET() {
  await connection();
  try {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return Response.json(
        {
          success: false,
          message: "DATABASE_URL is missing.",
        },
        { status: 500 }
      );
    }

    const sql = neon(databaseUrl);
    const result = await sql`SELECT NOW() AS current_time`;

    return Response.json({
      success: true,
      message: "CloudWise connected to Neon PostgreSQL!",
      database: "Connected",
      time: result[0].current_time,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    return Response.json(
      {
        success: false,
        message: "Database connection failed.",
      },
      { status: 500 }
    );
  }
}
