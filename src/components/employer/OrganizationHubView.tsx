"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { organizationsApi } from "@/lib/api/organizations";
import {
  ORG_ROLE_OPTIONS,
  normalizeCinInput,
  normalizeGstinInput,
  optionalCinSchema,
  optionalGstinSchema,
} from "@/lib/validators/organizations";
import type {
  OrganizationDetailResponse,
  OrgRoleEnum,
} from "@/types/organizations";

export function OrganizationsHubView() {
  const router = useRouter();
    const searchParams = useSearchParams();
  const [orgDetail, setOrgDetail] =
    useState<OrganizationDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Statutory GSTIN/CIN Update Form
  const [editingTax, setEditingTax] = useState(false);
  const [gstinDraft, setGstinDraft] = useState("");
  const [cinDraft, setCinDraft] = useState("");
  const [savingTax, setSavingTax] = useState(false);

  // Invite Teammate Form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgRoleEnum>("RECRUITER");
  const [inviting, setInviting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const summaries = await organizationsApi.listMine();
      const activeOrg = summaries.find((s) => s.status === "ACTIVE");

      if (!activeOrg) {
        router.replace("/onboarding/employer");
        return;
      }

      const detail = await organizationsApi.getDetail(activeOrg.org.id);
      setOrgDetail(detail);
      setGstinDraft(detail.gstin || "");
      setCinDraft(detail.cin || "");
      if (searchParams.get("verify") === "1") {
    setEditingTax(true);
        }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to load organization workspace."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleSaveTaxDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgDetail) return;
    setErrorMessage(null);
    setBannerMessage(null);

    const gCheck = optionalGstinSchema.safeParse(gstinDraft);
    if (!gCheck.success) {
      setErrorMessage(gCheck.error.issues[0]?.message || "Invalid GSTIN.");
      return;
    }

    const cCheck = optionalCinSchema.safeParse(cinDraft);
    if (!cCheck.success) {
      setErrorMessage(cCheck.error.issues[0]?.message || "Invalid CIN.");
      return;
    }

    setSavingTax(true);
    try {
      await organizationsApi.update(orgDetail.id, {
        gstin: gCheck.data || null,
        cin: cCheck.data || null,
      });
      setEditingTax(false);
      setBannerMessage(
        "GSTIN / CIN details saved and queued for compliance review."
      );
      await loadWorkspace();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Could not update GSTIN / CIN details."
      );
    } finally {
      setSavingTax(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgDetail) return;
    setErrorMessage(null);
    setBannerMessage(null);

    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail.endsWith(`@${orgDetail.domain}`)) {
      setErrorMessage(
        `Teammate email must belong to your verified domain (@${orgDetail.domain}).`
      );
      return;
    }

    setInviting(true);
    try {
      await organizationsApi.inviteMember(orgDetail.id, {
        email: cleanEmail,
        role: inviteRole,
      });
      setInviteEmail("");
      setBannerMessage(`Invitation sent to ${cleanEmail}.`);
      await loadWorkspace();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to send team invitation."
      );
    } finally {
      setInviting(false);
    }
  };

  const handleToggleMemberStatus = async (
    memberId: string,
    nextStatus: "ACTIVE" | "SUSPENDED"
  ) => {
    if (!orgDetail) return;
    setErrorMessage(null);
    try {
      await organizationsApi.updateMember(orgDetail.id, memberId, {
        status: nextStatus,
      });
      await loadWorkspace();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.detail : "Could not update member seat."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-36 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
        <div className="h-56 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!orgDetail) {
    return (
      <div className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-8 text-center">
        <p className="text-sm font-bold text-[#991B1B]">
          {errorMessage || "Organization workspace not found."}
        </p>
        <Link
          href="/onboarding/employer"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF]"
        >
          Set Up Company Workspace
        </Link>
      </div>
    );
  }

  const isVerified = orgDetail.verification_status === "VERIFIED";
  const isOwner = orgDetail.my_role === "ORG_OWNER";
  const canEditTax =
    orgDetail.my_role === "ORG_OWNER" || orgDetail.my_role === "FINANCE";

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      {bannerMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#059669] bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#065F46]"
        >
          {bannerMessage}
        </div>
      )}

      {/* Verification Status Banner */}
      {!isVerified && (
        <div
          role="status"
          className={`flex flex-col justify-between gap-3 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center ${
            orgDetail.verification_status === "REJECTED"
              ? "border-[#DC2626] bg-[#FEF2F2]"
              : "border-[#D99B26] bg-[#FDF8EC]"
          }`}
        >
          <div>
            <p
              className={`text-xs font-extrabold uppercase tracking-wider ${
                orgDetail.verification_status === "REJECTED"
                  ? "text-[#991B1B]"
                  : "text-[#9E6B11]"
              }`}
            >
              COMPANY VERIFICATION: {orgDetail.verification_status}
            </p>
            <p className="mt-1 text-xs font-medium text-[#0B192C]">
              {orgDetail.verification_status === "REJECTED"
                ? orgDetail.verification_notes ||
                  "Verification was declined. Please update your GSTIN or CIN below to re-submit."
                : "Our compliance team is reviewing your company details. Once verified, you can publish live jobs and unlock candidate contacts."}
            </p>
          </div>

          {canEditTax && (
            <button
              type="button"
              onClick={() => setEditingTax((prev) => !prev)}
              className="h-10 shrink-0 rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] cursor-pointer"
            >
              {editingTax ? "Close Editor" : "Update GSTIN / CIN"}
            </button>
          )}
        </div>
      )}

      {/* Company Header Card */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                isVerified
                  ? "border-[#059669] bg-[#ECFDF5] text-[#065F46]"
                  : "border-[#D99B26] bg-[#FDF8EC] text-[#9E6B11]"
              }`}
            >
              {isVerified ? "Verified Company ✓" : orgDetail.verification_status}
            </span>
            <span className="font-mono text-xs font-bold text-[#526071]">
              @{orgDetail.domain}
            </span>
            <span className="rounded bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-bold text-[#062463]">
              Your Role: {orgDetail.my_role.replace("_", " ")}
            </span>
          </div>

          <h1 className="mt-2 font-heading text-2xl font-extrabold text-[#031233]">
            {orgDetail.brand_name || orgDetail.legal_name}
          </h1>
          <p className="mt-1 text-xs font-medium text-[#526071]">
            {orgDetail.legal_name}
            {orgDetail.headquarters_city
              ? ` • ${orgDetail.headquarters_city}`
              : ""}
            {orgDetail.industry ? ` • ${orgDetail.industry}` : ""}
            {orgDetail.company_size
              ? ` • ${orgDetail.company_size} employees`
              : ""}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            className="h-10 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-4 text-xs font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
          >
            Refresh Status
          </button>
          <Link
            href="/jobs"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#062463] px-5 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91]"
          >
            View Live Job Board
          </Link>
        </div>
      </header>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 7 Columns: Team Seats & Invitations */}
        <section className="rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD7C9] pb-4">
            <div>
              <h2 className="font-heading text-base font-extrabold text-[#031233] sm:text-lg">
                Hiring Team &amp; Seats
              </h2>
              <p className="mt-0.5 text-xs text-[#526071]">
                {orgDetail.active_seats_used} of {orgDetail.max_seats} workspace
                seats in use
              </p>
            </div>
          </div>

          {/* Invite Teammate Form (ORG_OWNER only) */}
          {isOwner && (
            <form
              onSubmit={handleInviteMember}
              className="mt-4 rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-4"
            >
              <p className="text-xs font-extrabold text-[#031233]">
                Invite a Teammate (@{orgDetail.domain})
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_170px_auto]">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder={`colleague@${orgDetail.domain}`}
                  className="h-10 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-3 text-xs focus:border-[#062463] focus:outline-none"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as OrgRoleEnum)}
                  className="h-10 rounded-lg border border-[#DCD7C9] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#031233] focus:border-[#062463] focus:outline-none cursor-pointer"
                >
                  {ORG_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={inviting}
                  className="h-10 rounded-lg bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
                >
                  {inviting ? "Sending..." : "Send Invite"}
                </button>
              </div>
            </form>
          )}

          {/* Member List */}
          <div className="mt-4 divide-y divide-[#DCD7C9]">
            {orgDetail.members.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-[#031233]">
                    {member.invited_email}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#526071]">
                    Role:{" "}
                    <span className="font-bold text-[#062463]">
                      {member.role.replace("_", " ")}
                    </span>{" "}
                    &bull; Status:{" "}
                    <span
                      className={`font-bold ${
                        member.status === "ACTIVE"
                          ? "text-[#065F46]"
                          : member.status === "INVITED"
                            ? "text-[#9E6B11]"
                            : "text-[#991B1B]"
                      }`}
                    >
                      {member.status}
                    </span>
                  </p>
                </div>

                {isOwner && member.role !== "ORG_OWNER" && (
                  <button
                    type="button"
                    onClick={() =>
                      void handleToggleMemberStatus(
                        member.id,
                        member.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED"
                      )
                    }
                    className="h-8 rounded-lg border border-[#DCD7C9] bg-[#FAF9F6] px-3 text-[11px] font-bold text-[#031233] hover:border-[#062463] cursor-pointer"
                  >
                    {member.status === "SUSPENDED" ? "Reactivate" : "Suspend"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Right 5 Columns: Statutory & Compliance Card */}
        <aside className="space-y-4 rounded-2xl border border-[#DCD7C9] bg-[#FFFFFF] p-5 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#DCD7C9] pb-3.5">
            <h2 className="font-heading text-base font-extrabold text-[#031233]">
              Statutory Verification
            </h2>
            {canEditTax && (
              <button
                type="button"
                onClick={() => setEditingTax((prev) => !prev)}
                className="text-xs font-bold text-[#062463] underline cursor-pointer"
              >
                {editingTax ? "Cancel" : "Edit"}
              </button>
            )}
          </div>

          {editingTax ? (
            <form onSubmit={handleSaveTaxDetails} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  Indian GSTIN (15 chars)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={gstinDraft}
                  onChange={(e) =>
                    setGstinDraft(normalizeGstinInput(e.target.value))
                  }
                  placeholder="27AABCU9603R1ZM"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 font-mono text-xs uppercase focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B192C]">
                  MCA CIN (21 chars)
                </label>
                <input
                  type="text"
                  maxLength={21}
                  value={cinDraft}
                  onChange={(e) =>
                    setCinDraft(normalizeCinInput(e.target.value))
                  }
                  placeholder="U72900DL2020PTC365432"
                  className="mt-1 h-10 w-full rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] px-3 font-mono text-xs uppercase focus:border-[#062463] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingTax}
                className="h-10 w-full rounded-xl bg-[#062463] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#0F3D91] disabled:opacity-60 cursor-pointer"
              >
                {savingTax ? "Saving..." : "Save & Submit for Review"}
              </button>
            </form>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                <p className="text-[10px] font-bold uppercase text-[#526071]">
                  Indian GSTIN
                </p>
                <p className="mt-1 font-mono text-xs font-extrabold text-[#031233]">
                  {orgDetail.gstin || "Not provided yet"}
                </p>
              </div>

              <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                <p className="text-[10px] font-bold uppercase text-[#526071]">
                  MCA CIN
                </p>
                <p className="mt-1 font-mono text-xs font-extrabold text-[#031233]">
                  {orgDetail.cin || "Not provided yet"}
                </p>
              </div>

              {orgDetail.website_url && (
                <div className="rounded-xl border border-[#DCD7C9] bg-[#FAF9F6] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-[#526071]">
                    Verified Website
                  </p>
                  <a
                    href={orgDetail.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-bold text-[#062463] underline"
                  >
                    {orgDetail.website_url} &rarr;
                  </a>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}