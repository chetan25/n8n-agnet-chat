import { NextRequest, NextResponse } from "next/server";
import { AuthResponse } from "@/types";

const VALID_SECRET_KEY = process.env.SECRET_KEY || "";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { secretKey } = body;

    if (!secretKey) {
      return NextResponse.json<AuthResponse>(
        {
          success: false,
          error: "Secret key is required",
        },
        { status: 400 }
      );
    }

    if (!VALID_SECRET_KEY) {
      return NextResponse.json<AuthResponse>(
        {
          success: false,
          error: "Server configuration error: SECRET_KEY not set",
        },
        { status: 500 }
      );
    }

    // Validate secret key against environment variable
    if (secretKey === VALID_SECRET_KEY) {
      // In a real app, you would create a session here
      return NextResponse.json<AuthResponse>({
        success: true,
        message: "Authentication successful",
      });
    } else {
      return NextResponse.json<AuthResponse>(
        {
          success: false,
          error: "Invalid secret key",
        },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json<AuthResponse>(
      {
        success: false,
        error: "An error occurred during authentication",
      },
      { status: 500 }
    );
  }
}
