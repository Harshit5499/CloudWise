
import { NextResponse } from "next/server";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    "local";

  return NextResponse.json({
    status: "healthy",
    project: "CloudWise",
    name:"Harshit Sahu",
    rollno:"2500320100545",
    commit: commit,
    shortCommit:
      commit === "local" ? "local" : commit.substring(0, 7),
    environment: process.env.VERCEL_ENV || "development",
  });
}
