import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { Screen } from "@/components/states";
import { Button, Check, ChipGroup, Field, LinkText, Notice, Text, tap } from "@/components/ui";
import { ApiError, SITE_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { GOVERNORATES, PARTNER_TYPES, requiredConsents, SECTORS, SIGNUP_ROLES, STAGES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { colors, radius } from "@/lib/theme";

type SignupRole = (typeof SIGNUP_ROLES)[number];
type Form = Record<string, string | string[] | boolean>;

const STEPS = ["stepBasics", "stepRole", "stepProfile", "stepConsents"] as const;

export default function Register() {
  const { t, lang } = useI18n();
  const { register, biometric } = useAuth();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<SignupRole | null>(null);
  const [f, setF] = useState<Form>({ sectors: [], governorates: [], stages: [], partnerTypes: [], languages: [], consents: [], hasLicense: false, liabilityInsurance: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: string) => (v: string | string[] | boolean) => setF((p) => ({ ...p, [k]: v }));
  const str = (k: string) => (typeof f[k] === "string" ? (f[k] as string) : "");
  const list = (k: string) => (Array.isArray(f[k]) ? (f[k] as string[]) : []);
  const one = (k: string) => (v: string | string[]) => set(k)(v as string);
  const many = (k: string) => (v: string | string[]) => set(k)(v as string[]);

  const L = t.labels;
  const opts = <K extends string>(keys: readonly K[], labels: Record<K, string>) => keys.map((k) => ({ value: k, label: labels[k] }));
  const govOpts = opts(GOVERNORATES, L.governorate);

  // Light checks per step so people fix things before the last step; the server validates everything again.
  const stepValid = () => {
    if (step === 0) {
      if (!str("email").includes("@") || str("username").trim().length < 3 || str("phone").trim().length < 7 || !str("country").trim() || !str("city").trim())
        return t.auth.errors.required;
      if (str("password").length < 10) return t.auth.errors.passwordShort;
    }
    if (step === 1 && !role) return t.auth.errors.required;
    if (step === 2) {
      const need: Record<SignupRole, string[]> = {
        INVESTOR: ["investorType", "budget", "experience", "horizon", "riskTolerance", "fundsSource"],
        OWNER: ["stage", "legalForm", "field", "experienceYears", "governorate"],
        EFFORT: ["skills", "governorate", "availability"],
        ADVISOR: ["specialty", "yearsExperience"],
        LAWYER: ["specialty", "yearsExperience", "barAssociation", "barNumber"],
      };
      if (role && need[role].some((k) => !str(k).trim())) return t.auth.errors.required;
      if ((role === "ADVISOR" || role === "LAWYER") && !list("languages").length) return t.auth.errors.required;
    }
    if (step === 3 && role && !requiredConsents(role).every((c) => list("consents").includes(c))) return t.auth.errors.consents;
    return null;
  };

  const next = async () => {
    const problem = stepValid();
    if (problem) {
      tap("warning");
      return setError(problem);
    }
    setError(null);
    if (step < 3) return setStep(step + 1);
    setBusy(true);
    try {
      await register({ ...f, role });
      tap("success");
      if (biometric.kind) setTimeout(() => router.push("/biometric"), 350);
    } catch (e) {
      tap("warning");
      const code = e instanceof ApiError ? e.code : "generic";
      setError(code === "offline" ? t.app.common.offline : ((t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic));
      if (code === "emailTaken" || code === "usernameTaken" || code === "passwordShort" || code === "passwordWeak") setStep(0);
    } finally {
      setBusy(false);
    }
  };

  const A = t.auth;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen padTop={false}>
        {/* Progress */}
        <View style={{ gap: 10, paddingTop: 8 }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {STEPS.map((s, i) => (
              <View key={s} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= step ? colors.navy : colors.line }} />
            ))}
          </View>
          <Text weight="bold" size={22} accessibilityRole="header">
            {A[STEPS[step]]}
          </Text>
          <Text size={13} color={colors.slate}>
            {t.app.newProject.step.replace("{n}", String(step + 1)).replace("{total}", "4")}
          </Text>
        </View>

        {error ? <Notice tone="danger">{error}</Notice> : null}

        {step === 0 && (
          <>
            <Field label={A.email} value={str("email")} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
            <Field label={A.username} value={str("username")} onChangeText={set("username")} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" textContentType="nickname" />
            {/* "new-password" lets iOS / Android suggest a strong password and save it. */}
            <Field label={A.password} hint={A.errors.passwordShort} value={str("password")} onChangeText={set("password")} secureTextEntry autoComplete="new-password" textContentType="newPassword" passwordRules="minlength: 10;" />
            <Field label={A.phone} value={str("phone")} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Field label={A.country} value={str("country")} onChangeText={set("country")} autoComplete="country" textContentType="countryName" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label={A.city} value={str("city")} onChangeText={set("city")} textContentType="addressCity" />
              </View>
            </View>
          </>
        )}

        {step === 1 && (
          <View style={{ gap: 10 }} accessibilityRole="radiogroup" accessibilityLabel={A.chooseRole}>
            <Text weight="medium" color={colors.slate2}>
              {A.chooseRole}
            </Text>
            {SIGNUP_ROLES.map((r) => {
              const on = role === r;
              return (
                <Pressable
                  key={r}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    tap();
                    setRole(r);
                  }}
                  style={{
                    padding: 16,
                    gap: 2,
                    borderRadius: radius.lg,
                    borderWidth: on ? 2 : 1,
                    borderColor: on ? colors.navy : colors.line,
                    backgroundColor: on ? colors.limeTint : colors.white,
                  }}
                >
                  <Text weight="bold" size={16}>
                    {L.role[r]}
                  </Text>
                  <Text size={14} color={colors.slate}>
                    {L.roleHint[r]}
                  </Text>
                </Pressable>
              );
            })}
            {(role === "ADVISOR" || role === "LAWYER") && <Notice tone="warn">{A.professional.pendingNote}</Notice>}
          </View>
        )}

        {step === 2 && role === "INVESTOR" && (
          <>
            <ChipGroup label={A.investor.type} options={opts(["individual", "company", "fund", "group"] as const, A.investor.types)} value={str("investorType")} onChange={one("investorType")} />
            <ChipGroup label={A.investor.budget} options={opts(["0-10000", "10000-50000", "50000-250000", "250000-2000000"] as const, A.investor.budgets)} value={str("budget")} onChange={one("budget")} />
            <ChipGroup label={A.investor.experience} options={opts(["first", "few", "many"] as const, A.investor.experiences)} value={str("experience")} onChange={one("experience")} />
            <ChipGroup multi label={A.investor.sectors} hint={A.investor.anyHint} options={opts(SECTORS, L.sector)} value={list("sectors")} onChange={many("sectors")} />
            <ChipGroup multi label={A.investor.governorates} options={govOpts} value={list("governorates")} onChange={many("governorates")} />
            <ChipGroup multi label={A.investor.stages} options={opts(STAGES, L.stage)} value={list("stages")} onChange={many("stages")} />
            <ChipGroup multi label={A.investor.partnerTypes} options={opts(PARTNER_TYPES, L.partner)} value={list("partnerTypes")} onChange={many("partnerTypes")} />
            <ChipGroup label={A.investor.horizon} options={opts(["short", "mid", "long"] as const, A.investor.horizons)} value={str("horizon")} onChange={one("horizon")} />
            <ChipGroup label={A.investor.risk} options={opts(["low", "medium", "high"] as const, A.investor.risks)} value={str("riskTolerance")} onChange={one("riskTolerance")} />
            <ChipGroup label={A.investor.funds} options={opts(["salary", "business", "savings", "inheritance"] as const, A.investor.fundsOptions)} value={str("fundsSource")} onChange={one("fundsSource")} />
          </>
        )}

        {step === 2 && role === "OWNER" && (
          <>
            <ChipGroup label={A.owner.stage} options={opts(STAGES, L.stage)} value={str("stage")} onChange={one("stage")} />
            <ChipGroup label={A.owner.legalForm} options={opts(["individual", "company", "registering"] as const, A.owner.legalForms)} value={str("legalForm")} onChange={one("legalForm")} />
            <Field label={A.owner.field} value={str("field")} onChangeText={set("field")} />
            <ChipGroup label={A.owner.experience} options={opts(["lt2", "2to5", "gt5"] as const, A.owner.experiences)} value={str("experienceYears")} onChange={one("experienceYears")} />
            <ChipGroup label={A.owner.governorate} options={govOpts} value={str("governorate")} onChange={one("governorate")} />
            <Check label={A.owner.hasLicense} value={!!f.hasLicense} onChange={set("hasLicense")} />
          </>
        )}

        {step === 2 && role === "EFFORT" && (
          <>
            <Field label={A.effort.skills} value={str("skills")} onChangeText={set("skills")} multiline />
            <ChipGroup label={A.owner.governorate} options={govOpts} value={str("governorate")} onChange={one("governorate")} />
            <ChipGroup label={A.effort.availability} options={opts(["full", "part"] as const, A.effort.availabilities)} value={str("availability")} onChange={one("availability")} />
          </>
        )}

        {step === 2 && (role === "ADVISOR" || role === "LAWYER") && (
          <>
            <Text weight="bold" size={17}>
              {role === "LAWYER" ? A.professional.lawyerTitle : A.professional.advisorTitle}
            </Text>
            <Field label={A.professional.specialty} value={str("specialty")} onChangeText={set("specialty")} />
            <ChipGroup label={A.professional.years} options={opts(["lt5", "5to10", "gt10"] as const, A.professional.yearsOptions)} value={str("yearsExperience")} onChange={one("yearsExperience")} />
            {role === "LAWYER" && (
              <>
                <Field label={A.professional.barAssociation} value={str("barAssociation")} onChangeText={set("barAssociation")} />
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Field label={A.professional.barNumber} value={str("barNumber")} onChangeText={set("barNumber")} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label={A.professional.barBranch} optional value={str("barBranch")} onChangeText={set("barBranch")} />
                  </View>
                </View>
              </>
            )}
            <Field label={A.professional.qualification} optional value={str("qualification")} onChangeText={set("qualification")} />
            <ChipGroup
              multi
              label={A.professional.languages}
              options={[
                { value: "ar", label: "العربية" },
                { value: "en", label: "English" },
                { value: "tr", label: "Türkçe" },
                { value: "de", label: "Deutsch" },
              ]}
              value={list("languages")}
              onChange={many("languages")}
            />
            <Field label={A.professional.references} optional value={str("references")} onChangeText={set("references")} multiline />
            <Field label={A.professional.profileUrl} optional value={str("profileUrl")} onChangeText={set("profileUrl")} keyboardType="url" autoCapitalize="none" />
            <Check label={A.professional.insurance} value={!!f.liabilityInsurance} onChange={set("liabilityInsurance")} />
          </>
        )}

        {step === 3 && role && (
          <View style={{ gap: 4 }}>
            {requiredConsents(role).map((c) => (
              <Check
                key={c}
                label={A.consents[c]}
                value={list("consents").includes(c)}
                onChange={(on) => many("consents")(on ? [...list("consents"), c] : list("consents").filter((x) => x !== c))}
              />
            ))}
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 6, marginTop: 8 }}>
              <Text size={13} color={colors.slate2}>
                {t.legal.accept}
              </Text>
              <LinkText label={t.footer.terms} onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/terms`)} />
              <LinkText label={t.footer.privacy} onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/privacy`)} />
            </View>
            <Text size={13} color={colors.slate} style={{ marginTop: 8 }}>
              {t.footer.disclaimer}
            </Text>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
          {step > 0 ? <Button label={A.back} variant="outline" style={{ flex: 1 }} onPress={() => (setError(null), setStep(step - 1))} /> : null}
          <Button label={step === 3 ? A.create : A.next} loading={busy} style={{ flex: 2 }} onPress={next} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
          <Text color={colors.slate}>{A.haveAccount}</Text>
          <LinkText label={A.loginTitle} onPress={() => router.replace("/login")} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
