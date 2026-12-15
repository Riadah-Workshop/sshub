import "server-only";
import { db } from "@/lib/db";

export async function loadMe(userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      phone: true,
      role: true,
      status: true,
      verificationLevel: true,
      country: true,
      city: true,
      locale: true,
      emailVerifiedAt: true,
      createdAt: true,
      investorProfile: { select: { sectors: true, governorates: true, stages: true, partnerTypes: true, budgetMin: true, budgetMax: true } },
      ownerProfile: { select: { stage: true, field: true, governorate: true, skills: true, availability: true } },
      professionalProfile: { select: { specialty: true, barAssociation: true, barNumber: true, approvedAt: true } },
    },
  });
}
