import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hashPassword } from "better-auth/crypto";
import { sendPasswordResetOtpEmail } from "@/lib/email-service";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export const POST = async (req: Request) => {
  try {
    const body = await req.json().catch(() => null);
    const email = (body?.email || "").trim().toLowerCase();
    const action = body?.action || (body?.otp ? "verify-reset" : "send-otp");
    const otp = (body?.otp || "").trim();
    const newPassword = body?.newPassword;

    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    // 1. Verify that user exists in database
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "No account found with this email address." },
        { status: 404 }
      );
    }

    // ── Action 1: Send OTP to Email ──────────────────────────────────────────
    if (action === "send-otp") {
      // Generate a cryptographically random 6-digit numeric OTP
      const otpNumber = crypto.randomInt(100000, 999999).toString();
      const identifier = `password-reset:${email}`;
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

      // Remove any previous OTPs for this identifier
      await prisma.verification.deleteMany({
        where: { identifier },
      }).catch(() => {});

      // Save new OTP record in Prisma verification table
      await prisma.verification.create({
        data: {
          identifier,
          value: otpNumber,
          expiresAt,
        },
      });

      // Send OTP Email via SMTP / Mailer service
      const emailResult = await sendPasswordResetOtpEmail(email, otpNumber, user.name || "Admin");

      return NextResponse.json({
        success: true,
        message: "A 6-digit verification code has been sent to your email.",
        simulated: emailResult.simulated,
        expiresInMinutes: 10,
      });
    }

    // ── Action 2: Verify OTP and Reset Password ──────────────────────────────
    if (action === "verify-reset") {
      if (!otp) {
        return NextResponse.json(
          { error: "Please enter the 6-digit verification code sent to your email." },
          { status: 400 }
        );
      }

      if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters long." },
          { status: 400 }
        );
      }

      const identifier = `password-reset:${email}`;

      // Look up verification record
      const verification = await prisma.verification.findFirst({
        where: { identifier },
        orderBy: { createdAt: "desc" },
      });

      if (!verification) {
        return NextResponse.json(
          { error: "No pending verification code found. Please request a new OTP." },
          { status: 400 }
        );
      }

      // Check if OTP is expired
      if (new Date() > new Date(verification.expiresAt)) {
        await prisma.verification.delete({ where: { id: verification.id } }).catch(() => {});
        return NextResponse.json(
          { error: "The verification code has expired. Please request a new OTP." },
          { status: 400 }
        );
      }

      // Check if OTP matches
      if (verification.value !== otp) {
        return NextResponse.json(
          { error: "Invalid verification code. Please check the code and try again." },
          { status: 400 }
        );
      }

      // 2. Hash new password securely
      const hashedPassword = await hashPassword(newPassword);

      // 3. Update password in credentials account
      const credentialAccount = await prisma.account.findFirst({
        where: { userId: user.id, providerId: "credential" },
      });

      if (credentialAccount) {
        await prisma.account.update({
          where: { id: credentialAccount.id },
          data: { password: hashedPassword },
        });
      } else {
        await prisma.account.create({
          data: {
            userId: user.id,
            providerId: "credential",
            accountId: user.id,
            password: hashedPassword,
          },
        });
      }

      // 4. Delete used verification record
      await prisma.verification.delete({ where: { id: verification.id } }).catch(() => {});

      // 5. Invalidate all existing sessions so user must log in with new password
      await prisma.session.deleteMany({
        where: { userId: user.id },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: "Password reset successfully! You can now sign in.",
      });
    }

    return NextResponse.json({ error: "Invalid action specified." }, { status: 400 });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process password reset request." },
      { status: 500 }
    );
  }
};
