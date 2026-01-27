import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from "react-native";
import { Stack } from "expo-router";
import { useState, useMemo } from "react";
import * as ImagePicker from 'expo-image-picker';
import { Search, Activity, X, AlertTriangle, Check, Zap, RotateCcw, FileText } from "lucide-react-native";
import { scanDocumentWithPaddle, type ScanResult } from "@/services/ocr-service";

type AiModel = 'complications' | 'prognosis' | 'stage';

export default function AiAssistantScreen() {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [selectedModel, setSelectedModel] = useState<AiModel>('complications');

  const pickImage = async (useCamera: boolean) => {
    try {
      let result;
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert("Permission Required", "Camera permission is needed to scan documents.");
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          allowsEditing: true,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          allowsEditing: true,
        });
      }

      if (!result.canceled) {
        setImage(result.assets[0].uri);
        setResult(null);
      }
    } catch {
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const handleScan = async () => {
    if (!image) return;
    setLoading(true);
    try {
      const data = await scanDocumentWithPaddle(image);
      setResult(data);
    } catch {
      Alert.alert("Scan Failed", "Could not connect to OCR service.");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setImage(null);
    setResult(null);
  };

  // Mock AI Predictions logic
  const predictions = useMemo(() => {
    if (!result) return null;
    const { structured } = result;
    const hba1c = Number(structured.HbA1c) || 0;
    const duration = Number(structured.DurationYears) || 0;

    return {
      complications: [
        { name: "Neuropathy", risk: hba1c > 8 || duration > 10 ? 'High' : 'Moderate', color: hba1c > 8 ? '#ef4444' : '#f59e0b' },
        { name: "Nephropathy", risk: hba1c > 7.5 ? 'Moderate' : 'Low', color: hba1c > 7.5 ? '#f59e0b' : '#10b981' },
        { name: "Retinopathy", risk: duration > 5 && hba1c > 8 ? 'High' : 'Low', color: hba1c > 8 ? '#ef4444' : '#10b981' },
      ],
      prognosis: {
        score: Math.min(100, (hba1c * 8) + (duration * 2)).toFixed(0),
        timeToEvent: hba1c > 9 ? "12-18 Months" : hba1c > 8 ? "24-36 Months" : "48+ Months",
        recommendation: hba1c > 8 ? "Urgent Ophtha Referral" : "Annual Screening"
      },
      stage: {
        current: hba1c > 6.5 ? 'Diabetic' : hba1c > 5.7 ? 'Prediabetic' : 'Normal',
        nextStageRisk: hba1c > 8 ? '92%' : hba1c > 7 ? '65%' : '15%',
        trend: hba1c > 7 ? 'Progression Likely' : 'Stable'
      }
    };
  }, [result]);

  const renderModelResult = () => {
    if (!predictions) return null;

    switch (selectedModel) {
      case 'complications':
        return (
          <View style={styles.modelResultCard}>
            <Text style={styles.modelResultTitle}>Complications Risk Profile</Text>
            {predictions.complications.map((comp, i) => (
              <View key={i} style={styles.riskRow}>
                <View style={styles.riskInfo}>
                  <Text style={styles.riskName}>{comp.name}</Text>
                  <Text style={[styles.riskLevel, { color: comp.color }]}>{comp.risk}</Text>
                </View>
                <View style={styles.riskBarContainer}>
                  <View style={[styles.riskBar, { width: comp.risk === 'High' ? '90%' : comp.risk === 'Moderate' ? '50%' : '20%', backgroundColor: comp.color }]} />
                </View>
              </View>
            ))}
          </View>
        );
      case 'prognosis':
        return (
          <View style={styles.modelResultCard}>
            <Text style={styles.modelResultTitle}>Time-to-Prognosis (Retinopathy)</Text>
            <View style={styles.prognosisGrid}>
              <View style={styles.prognosisItem}>
                <Text style={styles.prognosisLabel}>Severity Score</Text>
                <Text style={styles.prognosisValue}>{predictions.prognosis.score}/100</Text>
              </View>
              <View style={styles.prognosisItem}>
                <Text style={styles.prognosisLabel}>Estimated Onset</Text>
                <Text style={[styles.prognosisValue, { color: '#ef4444' }]}>{predictions.prognosis.timeToEvent}</Text>
              </View>
            </View>
            <View style={styles.recommendationBox}>
              <AlertTriangle size={16} color="#991b1b" />
              <Text style={styles.recommendationText}>{predictions.prognosis.recommendation}</Text>
            </View>
          </View>
        );
      case 'stage':
        return (
          <View style={styles.modelResultCard}>
            <Text style={styles.modelResultTitle}>Disease Stage Transition</Text>
            <View style={styles.stageTimeline}>
              <View style={styles.stagePoint}>
                <View style={[styles.stageCircle, { backgroundColor: '#10b981' }]}><Check size={14} color="#fff" /></View>
                <Text style={styles.stageLabel}>Normal</Text>
              </View>
              <View style={styles.stageLine} />
              <View style={styles.stagePoint}>
                <View style={[styles.stageCircle, { backgroundColor: '#f59e0b' }]}><Check size={14} color="#fff" /></View>
                <Text style={styles.stageLabel}>Prediabetic</Text>
              </View>
              <View style={styles.stageLine} />
              <View style={styles.stagePoint}>
                <View style={[styles.stageCircle, { backgroundColor: predictions.stage.current === 'Diabetic' ? '#ef4444' : '#e2e8f0' }]}>
                  {predictions.stage.current === 'Diabetic' && <Check size={14} color="#fff" />}
                </View>
                <Text style={[styles.stageLabel, predictions.stage.current === 'Diabetic' && { color: '#ef4444', fontWeight: '700' }]}>Diabetic</Text>
              </View>
            </View>
            <View style={styles.stageInfoRow}>
              <View>
                <Text style={styles.stageInfoLabel}>Transition Risk</Text>
                <Text style={styles.stageInfoValue}>{predictions.stage.nextStageRisk}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.stageInfoLabel}>Current Trend</Text>
                <Text style={[styles.stageInfoValue, { color: '#ef4444' }]}>{predictions.stage.trend}</Text>
              </View>
            </View>
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.pageHeader}>
          <View>
            <Text style={styles.pageTitle}>AI Assistant Cockpit</Text>
            <Text style={styles.pageSubtitle}>Integrated OCR & Clinical Predictions</Text>
          </View>
          <View style={styles.aiBadge}>
            <Zap size={16} color="#fff" />
            <Text style={styles.aiBadgeText}>AI Active</Text>
          </View>
        </View>

        {/* OCR UPLOAD AREA */}
        {!image ? (
          <View style={styles.uploadCard}>
            <View style={styles.emptyState}>
              <View style={styles.iconCircle}>
                <Search size={40} color="#3b82f6" />
              </View>
              <Text style={styles.emptyTitle}>Upload Lab Report</Text>
              <Text style={styles.emptyDesc}>
                Drag & drop or select a document to extract features for the AI models.
              </Text>

              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => pickImage(true)}>
                  <Activity size={20} color="#fff" />
                  <Text style={styles.btnText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.btnSecondary]} onPress={() => pickImage(false)}>
                  <FileText size={20} color="#334155" />
                  <Text style={[styles.btnText, styles.textDark]}>Gallery</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.workspaceRow}>
            {/* Left: Input Image Preview */}
            <View style={styles.previewCard}>
              <View style={styles.previewContainer}>
                <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
                {loading ? (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#3b82f6" />
                    <Text style={styles.loadingText}>Extracting Features...</Text>
                  </View>
                ) : !result ? (
                  <TouchableOpacity style={styles.analyzeBtn} onPress={handleScan}>
                    <Activity size={20} color="#fff" />
                    <Text style={styles.btnText}>Run Extraction</Text>
                  </TouchableOpacity>
                ) : null}
                {!loading && (
                  <TouchableOpacity style={styles.clearBtn} onPress={clear}>
                    <X size={20} color="#fff" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Right/Bottom: Structured Features */}
            {result && (
              <View style={styles.featuresCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Extracted Features</Text>
                  <View style={styles.confBadge}><Text style={styles.confText}>99% Conf</Text></View>
                </View>
                <ScrollView nestedScrollEnabled style={styles.featuresScroll}>
                  {Object.entries(result.structured).map(([key, value]) => (
                    <View key={key} style={styles.featureRow}>
                      <Text style={styles.featureKey}>{key}</Text>
                      <Text style={styles.featureValue}>{value}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        {/* AI MODEL SELECTION & RESULTS */}
        {result && (
          <View style={styles.aiWorkspace}>
            <View style={styles.sectionHeader}>
              <Activity size={20} color="#3b82f6" />
              <Text style={styles.sectionTitle}>Model Prediction Engine</Text>
            </View>

            {/* Model Selector Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tab, selectedModel === 'complications' && styles.tabActive]}
                onPress={() => setSelectedModel('complications')}
              >
                <Text style={[styles.tabText, selectedModel === 'complications' && styles.tabTextActive]}>Complications</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, selectedModel === 'prognosis' && styles.tabActive]}
                onPress={() => setSelectedModel('prognosis')}
              >
                <Text style={[styles.tabText, selectedModel === 'prognosis' && styles.tabTextActive]}>Prognosis</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, selectedModel === 'stage' && styles.tabActive]}
                onPress={() => setSelectedModel('stage')}
              >
                <Text style={[styles.tabText, selectedModel === 'stage' && styles.tabTextActive]}>Transitions</Text>
              </TouchableOpacity>
            </View>

            {/* Results Display */}
            {renderModelResult()}

            <TouchableOpacity style={styles.newScanBtn} onPress={clear}>
              <RotateCcw size={16} color="#3b82f6" />
              <Text style={styles.newScanText}>Clear and New Analysis</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#eff6ff" },
  scroll: { padding: 16, paddingBottom: 40 },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pageTitle: { fontSize: 20, fontWeight: '700', color: '#1e293b' },
  pageSubtitle: { fontSize: 13, color: '#64748b' },
  aiBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#3b82f6', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  aiBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  uploadCard: { backgroundColor: '#fff', borderRadius: 20, borderStyle: 'dashed', borderWidth: 2, borderColor: '#cbd5e1', padding: 32 },
  emptyState: { alignItems: 'center' },
  iconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  btnRow: { flexDirection: 'row', gap: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#3b82f6', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12 },
  btnSecondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  btnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  textDark: { color: '#475569' },

  workspaceRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  previewCard: { flex: 1.2, backgroundColor: '#fff', borderRadius: 20, padding: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  previewContainer: { width: '100%', height: 300, backgroundColor: '#f8fafc', borderRadius: 12, overflow: 'hidden', position: 'relative' },
  previewImage: { width: '100%', height: '100%' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#3b82f6', fontSize: 14, fontWeight: '700' },
  analyzeBtn: { position: 'absolute', bottom: 12, left: 12, right: 12, backgroundColor: '#3b82f6', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, borderRadius: 10 },
  clearBtn: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.4)', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },

  featuresCard: { flex: 0.8, backgroundColor: '#fff', borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#3b82f6' },
  confBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  confText: { fontSize: 9, fontWeight: '700', color: '#059669' },
  featuresScroll: { flex: 1 },
  featureRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  featureKey: { fontSize: 11, color: '#64748b', marginBottom: 2 },
  featureValue: { fontSize: 13, fontWeight: '700', color: '#1e293b' },

  aiWorkspace: { marginTop: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1e293b' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 4, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: '#3b82f6' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  tabTextActive: { color: '#fff' },

  modelResultCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2, marginBottom: 16 },
  modelResultTitle: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 20 },
  riskRow: { marginBottom: 16 },
  riskInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  riskName: { fontSize: 13, fontWeight: '600', color: '#475569' },
  riskLevel: { fontSize: 12, fontWeight: '700' },
  riskBarContainer: { height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' },
  riskBar: { height: '100%', borderRadius: 4 },

  prognosisGrid: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  prognosisItem: { flex: 1, backgroundColor: '#f8fafc', padding: 16, borderRadius: 12 },
  prognosisLabel: { fontSize: 12, color: '#64748b', marginBottom: 6 },
  prognosisValue: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  recommendationBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fef2f2', padding: 12, borderRadius: 10 },
  recommendationText: { fontSize: 13, color: '#991b1b', fontWeight: '600' },

  stageTimeline: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, marginBottom: 24, justifyContent: 'space-between' },
  stagePoint: { alignItems: 'center', gap: 8 },
  stageCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  stageLine: { flex: 1, height: 2, backgroundColor: '#e2e8f0', marginHorizontal: 4, marginTop: -20 },
  stageLabel: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  stageInfoRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 16 },
  stageInfoLabel: { fontSize: 11, color: '#64748b', marginBottom: 4 },
  stageInfoValue: { fontSize: 16, fontWeight: '700', color: '#1e293b' },

  newScanBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  newScanText: { color: '#3b82f6', fontWeight: '600', fontSize: 14 }
});
