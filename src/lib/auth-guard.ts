import { getSessionCached } from "./auth-cache";
import { NextResponse } from "next/server";

interface PublishableResource {
  isDraft: boolean;
  visibility: string;
  publishedAt?: Date | null;
}

/**
 * Validates whether the requester has permission to view the resource.
 * If the resource is draft, private, or scheduled in the future, it requires an active session.
 * Returns true if authorized, or a NextResponse (404) if unauthorized.
 */
export const authorizeResourceAccess = async (
  resource: PublishableResource
): Promise<true | NextResponse> => {
  const isDraft = resource.isDraft === true;
  const isPrivate = resource.visibility !== "public";
  const isFutureScheduled = resource.publishedAt
    ? new Date(resource.publishedAt) > new Date()
    : false;

  if (isDraft || isPrivate || isFutureScheduled) {
    const session = await getSessionCached();
    if (!session) {
      return NextResponse.json({ error: "Resource not found" }, { status: 404 });
    }
  }

  return true;
};

/**
 * Verifies if the requester has a valid active session and strictly admin privileges.
 */
export const authorizeAdmin = async (): Promise<{ session: any } | NextResponse> => {
  const session = await getSessionCached();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const role = (session.user as any)?.role;
  if (role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  return { session };
};

/**
 * Verifies if the requester has permission to create content (admin, editor, or author).
 */
export const authorizeContentAction = async (): Promise<{ session: any } | NextResponse> => {
  const session = await getSessionCached();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const role = (session.user as any)?.role;
  if (role !== "admin" && role !== "editor" && role !== "author") {
    return NextResponse.json({ error: "Forbidden: Insufficient privileges" }, { status: 403 });
  }

  return { session };
};

/**
 * Verifies if the requester has permission to edit or delete a specific resource.
 * - Admin & Editor: Can edit or delete ANY resource.
 * - Author: Can edit or delete ONLY resources created by themselves (matching authorId).
 */
export const authorizeResourceEditOrDelete = async (
  resourceAuthorId?: string | null
): Promise<{ session: any } | NextResponse> => {
  const session = await getSessionCached();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const role = (session.user as any)?.role;
  if (role === "admin" || role === "editor") {
    return { session };
  }

  if (role === "author") {
    if (resourceAuthorId !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: Authors can only edit or delete their own posts." },
        { status: 403 }
      );
    }
    return { session };
  }

  return NextResponse.json({ error: "Forbidden: Insufficient privileges" }, { status: 403 });
};

/**
 * Legacy compatibility alias for authorizeAdminOrEditor (allows admin, editor, or author).
 */
export const authorizeAdminOrEditor = async (): Promise<{ session: any } | NextResponse> => {
  return authorizeContentAction();
};
