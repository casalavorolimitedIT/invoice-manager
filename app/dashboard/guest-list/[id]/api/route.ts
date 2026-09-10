import { NextResponse } from "next/server";
import { createActionClient } from "@/lib/supabase/action";
import {
  guestSchemaWithSpaCheck,
  normalizeGuestSourceFields,
  normalizeGuestSpaFields,
} from "@/lib/types/invoice";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createActionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const result = guestSchemaWithSpaCheck.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: "Please fix the errors below.", fieldErrors: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("guests").update(normalizeGuestSourceFields(normalizeGuestSpaFields(result.data))).eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createActionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { error } = await supabase.from("guests").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}