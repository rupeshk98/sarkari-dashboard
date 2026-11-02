import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getSessionCached } from "@/lib/auth-cache";
import { headers } from "next/headers";
import { hashPassword } from "better-auth/crypto";

export const GET = async (_req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        image: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(users);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch users" }, { status: 500 });
  }
}

export const PATCH = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId, name, email, role, currentPassword, newPassword } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "Missing required user ID" }, { status: 400 });
    }

    const isSelfUpdate = session.user.id === userId;
    const isAdmin = (session.user as any).role === "admin";

    if (!isSelfUpdate && !isAdmin) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    if (role && !["admin", "editor", "author"].includes(role)) {
      return NextResponse.json({ error: "Invalid role value" }, { status: 400 });
    }

    if (role && !isAdmin) {
      return NextResponse.json({ error: "Only administrators can change roles." }, { status: 403 });
    }

    if (isSelfUpdate && role && role !== "admin") {
      return NextResponse.json({ error: "You cannot change your own administrative role." }, { status: 403 });
    }

    // Password Update Logic
    if (newPassword) {
      if (typeof newPassword !== "string" || newPassword.length < 8) {
        return NextResponse.json({ error: "Password must be at least 8 characters long." }, { status: 400 });
      }

      if (isSelfUpdate && currentPassword) {
        try {
          await auth.api.changePassword({
            body: {
              currentPassword,
              newPassword,
              revokeOtherSessions: true,
            },
            headers: await headers(),
          });
        } catch (pwError: any) {
          return NextResponse.json(
            { error: pwError.message || "Failed to change password. Please check your current password." },
            { status: 400 }
          );
        }
      } else if (isAdmin) {
        const hashedPassword = await hashPassword(newPassword);

        const credentialAccount = await prisma.account.findFirst({
          where: { userId, providerId: "credential" },
        });

        if (credentialAccount) {
          await prisma.account.update({
            where: { id: credentialAccount.id },
            data: { password: hashedPassword },
          });
        } else {
          await prisma.account.create({
            data: {
              userId,
              providerId: "credential",
              accountId: userId,
              password: hashedPassword,
            },
          });
        }

        if (!isSelfUpdate) {
          await prisma.session.deleteMany({
            where: { userId },
          });
        }
      } else {
        return NextResponse.json({ error: "Current password is required to change password." }, { status: 400 });
      }
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (role) updateData.role = role;

    let updatedUser = null;
    if (Object.keys(updateData).length > 0) {
      updatedUser = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });
    } else {
      updatedUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });
    }

    return NextResponse.json({ ...updatedUser, message: "User updated successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update user profile" }, { status: 500 });
  }
}

export const POST = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const { email, password, name, role } = body || {};

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Missing required fields: email, password, name, role" }, { status: 400 });
    }

    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters long" }, { status: 400 });
    }

    if (!["admin", "editor", "author"].includes(role)) {
      return NextResponse.json({ error: "Invalid role value" }, { status: 400 });
    }

    let result;
    try {
      result = await auth.api.signUpEmail({
        body: {
          email,
          password,
          name,
        },
      });
    } catch (authErr: any) {
      return NextResponse.json({ error: authErr.message || "Failed to create user account" }, { status: 400 });
    }

    if (!result?.user?.id) {
      return NextResponse.json({ error: "Failed to create user account" }, { status: 500 });
    }

    // Explicitly set the requested role and rollback user creation if role assignment fails
    let updatedUser;
    try {
      updatedUser = await prisma.user.update({
        where: { id: result.user.id },
        data: { role },
      });
    } catch (roleErr: any) {
      // Rollback user creation if role assignment fails
      await prisma.user.delete({ where: { id: result.user.id } }).catch(() => null);
      return NextResponse.json({ error: "Failed to assign role. User creation rolled back." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role || role,
        createdAt: result.user.createdAt,
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create user" }, { status: 500 });
  }
}

export const DELETE = async (req: Request) => {
  try {
    const session = await getSessionCached();

    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing user ID parameter" }, { status: 400 });
    }

    if (session.user.id === userId) {
      return NextResponse.json({ error: "You cannot delete your own active administrator account." }, { status: 403 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Transactionally clean up user sessions, accounts, and delete user safely
    await prisma.$transaction([
      prisma.session.deleteMany({ where: { userId } }),
      prisma.account.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return NextResponse.json({ success: true, message: "User account deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to delete user account" }, { status: 500 });
  }
}
