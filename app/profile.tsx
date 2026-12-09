import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { membersApi, type MemberProfileInput, type MemberResponse, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Badge, Button, Card, Field, Input, FONT_BOLD } from "@/components/ui";

function ProfileForm({
  profile,
  onSaved,
}: {
  profile: MemberResponse | null;
  onSaved: (p: MemberResponse) => void;
}) {
  const { authFetch } = useAuth();
  const isCreate = !profile;
  const locked = profile?.kycStatus === "APPROVED";

  const [firstName, setFirstName] = useState(profile?.firstName ?? "");
  const [lastName, setLastName] = useState(profile?.lastName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(profile?.dateOfBirth ?? "");
  const [address, setAddress] = useState(profile?.address ?? "");
  const [bvn, setBvn] = useState("");

  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    setFields({});
    setMessage("");
    setFailure("");
    setSubmitting(true);
    const payload: MemberProfileInput = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dateOfBirth: dateOfBirth.trim() || null,
      address: address.trim() || null,
      bvn: bvn.trim() || undefined,
    };
    try {
      const saved = isCreate
        ? await authFetch((t) => membersApi.createMyProfile(t, payload))
        : await authFetch((t) => membersApi.updateMyProfile(t, payload));
      onSaved(saved);
      setBvn("");
      setMessage(isCreate ? "Profile created. Next, upload your documents." : "Profile updated.");
    } catch (e) {
      if (e instanceof ApiError) {
        setFailure(e.detail);
        setFields(e.errors ?? {});
      } else {
        setFailure("Something went wrong");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {locked ? <Alert tone="info">Your KYC is approved, so your profile is locked.</Alert> : null}
      <Card style={{ gap: 14 }}>
        {failure ? <Alert tone="error">{failure}</Alert> : null}
        <Field label="First name" error={fields.firstName}>
          <Input value={firstName} onChangeText={setFirstName} editable={!locked} invalid={!!fields.firstName} />
        </Field>
        <Field label="Last name" error={fields.lastName}>
          <Input value={lastName} onChangeText={setLastName} editable={!locked} invalid={!!fields.lastName} />
        </Field>
        <Field label="Date of birth" hint="YYYY-MM-DD" error={fields.dateOfBirth}>
          <Input placeholder="1995-04-23" value={dateOfBirth} onChangeText={setDateOfBirth} editable={!locked} invalid={!!fields.dateOfBirth} />
        </Field>
        <Field label="Address" error={fields.address}>
          <Input value={address} onChangeText={setAddress} editable={!locked} multiline />
        </Field>
        <Field
          label="BVN"
          hint={profile?.bvnMasked ? `On file: ${profile.bvnMasked}. Enter a new 11-digit BVN to replace it.` : "11-digit Bank Verification Number. Stored encrypted."}
          error={fields.bvn}
        >
          <Input
            placeholder={profile?.bvnMasked ? "•••••••••••" : "12345678901"}
            keyboardType="number-pad"
            maxLength={11}
            value={bvn}
            onChangeText={(t) => setBvn(t.replace(/\D/g, ""))}
            editable={!locked}
            invalid={!!fields.bvn}
          />
        </Field>
        {!locked ? <Button title={isCreate ? "Create profile" : "Save changes"} onPress={onSubmit} loading={submitting} /> : null}
      </Card>
    </>
  );
}

export default function Profile() {
  const { colors } = useTheme();
  const { profile, loaded, error, setProfile } = useMemberProfile();

  return (
    <GuardedScreen title="Member profile">
      {!loaded ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <>
          {profile ? (
            <View style={{ gap: 6 }}>
              <View style={styles.badgeRow}>
                <Badge value={profile.kycStatus} />
              </View>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                Member no.{" "}
                <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }}>
                  {profile.memberNo}
                </Text>
                {"  ·  Ref "}
                <Text style={{ color: colors.text, fontFamily: FONT_BOLD, fontWeight: "700" }} selectable>
                  {profile.publicId}
                </Text>
              </Text>
            </View>
          ) : null}
          {error ? <Alert tone="error">{error}</Alert> : null}
          <ProfileForm key={profile?.id ?? "new"} profile={profile} onSaved={setProfile} />
        </>
      )}
    </GuardedScreen>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 32, alignItems: "center" },
  badgeRow: { flexDirection: "row" },
});
