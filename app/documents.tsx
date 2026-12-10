import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  ApiError,
  KYC_DOCUMENT_TYPES,
  kycApi,
  type KycDocumentResponse,
  type KycDocumentType,
  type UploadFile,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useMemberProfile } from "@/lib/use-member";
import { useTheme, type ThemeColors } from "@/lib/theme";
import { GuardedScreen } from "@/components/Screen";
import { Alert, Button, Card, useThemedStyles } from "@/components/ui";

const TYPE_LABELS: Record<KycDocumentType, string> = {
  NATIONAL_ID: "National ID",
  PASSPORT: "Passport",
  DRIVERS_LICENSE: "Driver's licence",
  UTILITY_BILL: "Utility bill",
  PHOTO: "Photo",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Documents() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { authFetch } = useAuth();
  const { profile, loaded: profileLoaded } = useMemberProfile();
  const memberId = profile?.publicId ?? null;

  const [docs, setDocs] = useState<KycDocumentResponse[]>([]);
  const [listed, setListed] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [type, setType] = useState<KycDocumentType>("NATIONAL_ID");
  const [uploading, setUploading] = useState(false);

  const fetchDocs = useCallback(async (): Promise<KycDocumentResponse[]> => {
    if (!memberId) return [];
    return authFetch((t) => kycApi.list(t, memberId));
  }, [authFetch, memberId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchDocs();
        if (active) {
          setDocs(list);
          setError("");
        }
      } catch (e) {
        if (active) setError(e instanceof ApiError ? e.detail : "Could not load documents.");
      } finally {
        if (active) setListed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchDocs]);

  async function pickAndUpload() {
    if (!memberId) return;
    setError("");
    setOk("");
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/jpeg", "image/png", "application/pdf"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    const file: UploadFile = {
      uri: asset.uri,
      name: asset.name ?? "document",
      type: asset.mimeType ?? "application/octet-stream",
    };
    setUploading(true);
    try {
      await authFetch((t) => kycApi.upload(t, memberId, type, file));
      setOk(`Uploaded ${TYPE_LABELS[type]}.`);
      setDocs(await fetchDocs());
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  if (!profileLoaded) {
    return (
      <GuardedScreen title="KYC documents">
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </GuardedScreen>
    );
  }

  if (!profile) {
    return (
      <GuardedScreen title="KYC documents">
        <Alert tone="info">Create your member profile before uploading documents.</Alert>
        <Button title="Go to profile" onPress={() => router.replace("/profile")} />
      </GuardedScreen>
    );
  }

  return (
    <GuardedScreen title="KYC documents">
      <Card style={{ gap: 12 }}>
        <Text style={styles.cardTitle}>Upload a document</Text>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {ok ? <Alert tone="success">{ok}</Alert> : null}
        <Text style={styles.label}>Document type</Text>
        <View style={styles.chips}>
          {KYC_DOCUMENT_TYPES.map((t) => {
            const active = t === type;
            return (
              <Pressable key={t} onPress={() => setType(t)} style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{TYPE_LABELS[t]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Button title="Choose file & upload" onPress={pickAndUpload} loading={uploading} />
        <Text style={styles.hint}>JPEG, PNG or PDF, up to 5 MB.</Text>
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={styles.cardTitle}>Your documents</Text>
        {!listed ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand} />
          </View>
        ) : docs.length === 0 ? (
          <Text style={styles.empty}>No documents uploaded yet.</Text>
        ) : (
          docs.map((doc) => (
            <View key={doc.id} style={styles.docRow}>
              <Text style={styles.docTitle}>{TYPE_LABELS[doc.type]}</Text>
              <Text style={styles.docMeta}>
                {doc.originalName} · {formatSize(doc.sizeBytes)} · {new Date(doc.uploadedAt).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </Card>
    </GuardedScreen>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    center: { paddingVertical: 24, alignItems: "center" },
    cardTitle: { fontSize: 16, fontWeight: "700", color: c.text, fontFamily: "PlusJakartaBold" },
    label: { fontSize: 14, fontWeight: "600", color: c.text, fontFamily: "PlusJakartaBold" },
    hint: { fontSize: 12, color: c.muted, fontFamily: "PlusJakarta" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: { borderWidth: 1, borderColor: c.inputBorder, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
    chipActive: { backgroundColor: c.brand, borderColor: c.brand },
    chipText: { color: c.text, fontSize: 13, fontWeight: "600", fontFamily: "PlusJakartaBold" },
    chipTextActive: { color: c.onBrand },
    empty: { color: c.muted, fontSize: 14, fontFamily: "PlusJakarta" },
    docRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: c.border, gap: 2 },
    docTitle: { fontWeight: "600", color: c.text, fontFamily: "PlusJakartaBold" },
    docMeta: { fontSize: 12, color: c.muted, fontFamily: "PlusJakarta" },
  });
