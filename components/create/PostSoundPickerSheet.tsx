import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { colors, borderRadius, spacing } from '@/theme';
import { AccentComposerFrame } from '@/components/ui/AccentComposerFrame';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { postsService } from '@/services/supabase';
import { savedSoundsService } from '@/services/supabase/savedSounds';
import { audioPreview } from '@/lib/audioPreview';
import { getSoundRowPickerListWindow } from '@/lib/feedVideoListWindow';
import type { PostSoundAttachment } from '@/lib/postSound/types';
import {
  pickUploadAudioFile,
  pickUploadVideoForSound,
  pickedUploadToAttachment,
} from '@/lib/postSound/pickUploadSound';
import type { SoundLibraryRow, ViralSoundRow } from '@/types';
import { analytics } from '@/lib/analytics';

const LIST_WINDOW = getSoundRowPickerListWindow();
const NATIVE_PICKER_DISMISS_MS = Platform.OS === 'ios' ? 400 : 120;

type PulseTab = 'trending' | 'search' | 'saved';
type SourceTab = 'pulseverse' | 'upload';

interface Props {
  visible: boolean;
  userId: string | null | undefined;
  userDisplayName?: string | null;
  currentAttachment: PostSoundAttachment | null;
  onClose: () => void;
  onSelect: (attachment: PostSoundAttachment) => void;
  /** Called after a local audio/video pick — parent should show credit sheet. */
  onUploadPicked: (attachment: PostSoundAttachment) => void;
}

function viralToAttachment(row: ViralSoundRow): PostSoundAttachment {
  return {
    source: 'pulseverse_sound',
    id: row.postId,
    sourcePostId: row.postId,
    title: row.soundTitle,
    artist: row.creatorDisplayName,
    artworkUrl: row.thumbnailUrl,
    mediaUrl: row.mediaUrl,
  };
}

function libraryToAttachment(row: SoundLibraryRow): PostSoundAttachment {
  return {
    source: 'pulseverse_sound',
    id: row.postId,
    sourcePostId: row.postId,
    title: row.soundTitle,
    artist: row.creatorDisplayName,
    artworkUrl: row.thumbnailUrl,
    mediaUrl: row.mediaUrl,
  };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Creator Studio sound picker — PulseVerse catalog or upload your own audio/video-as-audio. */
export function PostSoundPickerSheet({
  visible,
  userId,
  currentAttachment,
  onClose,
  onSelect,
  onUploadPicked,
}: Props) {
  const insets = useSafeAreaInsets();
  const [sourceTab, setSourceTab] = useState<SourceTab>('pulseverse');
  const [pulseTab, setPulseTab] = useState<PulseTab>('trending');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [nativePickActive, setNativePickActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [viralRows, setViralRows] = useState<ViralSoundRow[]>([]);
  const [searchRows, setSearchRows] = useState<SoundLibraryRow[]>([]);
  const [savedRows, setSavedRows] = useState<SoundLibraryRow[]>([]);

  useEffect(() => {
    if (!visible) {
      void audioPreview.stop();
      setNativePickActive(false);
      setUploadBusy(false);
      setUploadError(null);
      return;
    }
    analytics.track('creator_add_sound_opened', { surface: 'photo_composer' });
  }, [visible]);

  useEffect(() => {
    if (!visible || sourceTab !== 'pulseverse') return;
    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        if (pulseTab === 'trending') {
          const rows = await postsService.getViralSoundsThisWeek({ limit: 25 });
          if (!cancelled) setViralRows(rows);
        } else if (pulseTab === 'search') {
          const q = query.trim();
          if (q.length < 2) {
            if (!cancelled) setSearchRows([]);
          } else {
            const rows = await postsService.searchSoundLibrary(q, 25);
            if (!cancelled) setSearchRows(rows);
          }
        } else if (pulseTab === 'saved' && userId) {
          const ids = await savedSoundsService.listSourcePostIds(userId, 25);
          if (ids.length === 0) {
            if (!cancelled) setSavedRows([]);
          } else {
            const postsMap = await postsService.getByIds(ids, userId);
            const posts = ids
              .map((id) => postsMap.get(id))
              .filter((p): p is NonNullable<typeof p> => Boolean(p));
            if (!cancelled) {
              setSavedRows(
                posts
                  .filter((p) => p.type === 'video' && p.mediaUrl?.trim())
                  .map((p) => ({
                    postId: p.id,
                    soundTitle: p.soundTitle?.trim() || p.caption?.trim()?.slice(0, 80) || 'Original sound',
                    mediaUrl: p.mediaUrl,
                    thumbnailUrl: p.thumbnailUrl,
                    creatorId: p.creatorId,
                    creatorDisplayName: p.creator.displayName,
                    creatorAvatarUrl: p.creator.avatarUrl,
                    remixCount: 0,
                  })),
              );
            }
          }
        } else if (!cancelled) {
          setSavedRows([]);
        }
      } catch (e) {
        if (__DEV__) console.warn('[PostSoundPickerSheet]', e);
        if (!cancelled) {
          setViralRows([]);
          setSearchRows([]);
          setSavedRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, sourceTab, pulseTab, query, userId]);

  const pulseItems = useMemo((): PostSoundAttachment[] => {
    if (pulseTab === 'trending') return viralRows.map(viralToAttachment);
    if (pulseTab === 'search') return searchRows.map(libraryToAttachment);
    return savedRows.map(libraryToAttachment);
  }, [pulseTab, viralRows, searchRows, savedRows]);

  const pickPulse = useCallback(
    (item: PostSoundAttachment) => {
      void audioPreview.stop();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      analytics.track('creator_sound_selected', { source: 'pulseverse_sound' });
      onSelect(item);
      onClose();
    },
    [onClose, onSelect],
  );

  const runUploadPick = useCallback(
    async (mode: 'audio' | 'video') => {
      setUploadError(null);
      setUploadBusy(true);
      setNativePickActive(true);

      try {
        // Native pickers fail silently when presented over a RN Modal — dismiss first.
        await wait(NATIVE_PICKER_DISMISS_MS);

        const picked =
          mode === 'audio' ? await pickUploadAudioFile() : await pickUploadVideoForSound();
        if (!picked) return;

        onUploadPicked(pickedUploadToAttachment(picked));
        onClose();
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Could not load that file';
        setUploadError(msg);
        if (__DEV__) console.warn('[PostSoundPickerSheet] upload pick failed', e);
      } finally {
        setUploadBusy(false);
        setNativePickActive(false);
      }
    },
    [onClose, onUploadPicked],
  );

  const emptyHint = useMemo(() => {
    if (pulseTab === 'search' && query.trim().length < 2) {
      return 'Type at least 2 characters to search PulseVerse sounds.';
    }
    if (pulseTab === 'saved' && !userId) return 'Sign in to see saved sounds.';
    if (pulseTab === 'saved') return 'No saved sounds yet — save sounds from the feed to see them here.';
    if (pulseTab === 'search') return 'No matching sounds.';
    return 'No trending sounds this week.';
  }, [pulseTab, query, userId]);

  const modalVisible = visible && !nativePickActive;

  return (
    <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>Add Sound</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={colors.dark.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.sourceTabs}>
            <TouchableOpacity
              style={[styles.sourceTab, sourceTab === 'pulseverse' && styles.sourceTabOn]}
              onPress={() => setSourceTab('pulseverse')}
            >
              <Text style={[styles.sourceTabText, sourceTab === 'pulseverse' && styles.sourceTabTextOn]}>
                PulseVerse Sounds
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sourceTab, sourceTab === 'upload' && styles.sourceTabOn]}
              onPress={() => setSourceTab('upload')}
            >
              <Text style={[styles.sourceTabText, sourceTab === 'upload' && styles.sourceTabTextOn]}>
                Upload yours
              </Text>
            </TouchableOpacity>
          </View>

          {sourceTab === 'pulseverse' ? (
            <>
              <View style={styles.pulseTabs}>
                {(['trending', 'search', 'saved'] as PulseTab[]).map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    style={[styles.pulseChip, pulseTab === tab && styles.pulseChipOn]}
                    onPress={() => setPulseTab(tab)}
                  >
                    <Text style={[styles.pulseChipText, pulseTab === tab && styles.pulseChipTextOn]}>
                      {tab === 'trending' ? 'Trending' : tab === 'search' ? 'Search' : 'Saved'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {pulseTab === 'search' ? (
                <AccentComposerFrame accentColor={colors.primary.teal} hint="Search sounds" compact noShadow>
                  <View style={styles.searchRow}>
                    <Ionicons name="search-outline" size={18} color={colors.dark.textMuted} />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Search sounds or titles"
                      placeholderTextColor={colors.dark.textMuted}
                      style={styles.searchInput}
                      autoCorrect={false}
                      autoCapitalize="none"
                    />
                  </View>
                </AccentComposerFrame>
              ) : null}

              {loading ? (
                <View style={styles.center}>
                  <ActivityIndicator color={colors.primary.teal} />
                </View>
              ) : pulseItems.length === 0 ? (
                <View style={styles.center}>
                  <Text style={styles.emptyText}>{emptyHint}</Text>
                </View>
              ) : (
                <FlatList
                  data={pulseItems}
                  keyExtractor={(item) => item.id}
                  style={{ maxHeight: 420 }}
                  initialNumToRender={LIST_WINDOW.initialNumToRender}
                  maxToRenderPerBatch={LIST_WINDOW.maxToRenderPerBatch}
                  windowSize={LIST_WINDOW.windowSize}
                  renderItem={({ item }) => {
                    const isOn = currentAttachment?.id === item.id && currentAttachment?.source === item.source;
                    const previewId = `pv-${item.id}`;
                    return (
                      <TouchableOpacity
                        style={[styles.row, isOn && styles.rowOn]}
                        activeOpacity={0.85}
                        onPress={() => pickPulse(item)}
                        onLongPress={() => {
                          if (item.mediaUrl) void audioPreview.toggle(previewId, item.mediaUrl);
                        }}
                      >
                        {item.artworkUrl ? (
                          <Image
                            source={{ uri: item.artworkUrl }}
                            style={styles.thumb}
                            contentFit="cover"
                            {...pulseImageListThumbProps}
                          />
                        ) : (
                          <View style={[styles.thumb, styles.thumbPh]}>
                            <Ionicons name="musical-notes" size={20} color={colors.primary.gold} />
                          </View>
                        )}
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
                          <Text style={styles.rowMeta} numberOfLines={1}>
                            {item.artist ?? 'PulseVerse Sound'}
                          </Text>
                        </View>
                        <Ionicons
                          name={isOn ? 'checkmark-circle' : 'add-circle-outline'}
                          size={26}
                          color={isOn ? colors.primary.teal : colors.dark.textMuted}
                        />
                      </TouchableOpacity>
                    );
                  }}
                />
              )}
            </>
          ) : (
            <View style={styles.uploadPanel}>
              <Text style={styles.uploadIntro}>
                Add your own soundtrack. You must credit the audio creator before posting.
                Photo posts play audio only — video is never shown on the post.
              </Text>

              <TouchableOpacity
                style={styles.uploadBtn}
                activeOpacity={0.85}
                disabled={uploadBusy}
                onPress={() => void runUploadPick('audio')}
              >
                <Ionicons name="musical-note" size={22} color={colors.primary.teal} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.uploadBtnTitle}>Upload audio file</Text>
                  <Text style={styles.uploadBtnSub}>MP3, M4A, WAV, and other audio formats</Text>
                </View>
                {uploadBusy ? (
                  <ActivityIndicator color={colors.primary.teal} />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color={colors.dark.textMuted} />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.uploadBtn}
                activeOpacity={0.85}
                disabled={uploadBusy}
                onPress={() => void runUploadPick('video')}
              >
                <Ionicons name="videocam-outline" size={22} color={colors.primary.teal} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.uploadBtnTitle}>Use audio from a video</Text>
                  <Text style={styles.uploadBtnSub}>Pick a clip from your library — only the sound is used</Text>
                </View>
                {uploadBusy ? (
                  <ActivityIndicator color={colors.primary.teal} />
                ) : (
                  <Ionicons name="chevron-forward" size={20} color={colors.dark.textMuted} />
                )}
              </TouchableOpacity>

              {uploadError ? <Text style={styles.uploadError}>{uploadError}</Text> : null}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.dark.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.dark.border,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.dark.text },
  sourceTabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  sourceTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
    alignItems: 'center',
  },
  sourceTabOn: {
    backgroundColor: 'rgba(20,184,166,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.35)',
  },
  sourceTabText: { fontSize: 12, fontWeight: '700', color: colors.dark.textMuted },
  sourceTabTextOn: { color: colors.primary.teal },
  pulseTabs: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  pulseChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.dark.cardAlt,
  },
  pulseChipOn: { backgroundColor: 'rgba(20,184,166,0.15)' },
  pulseChipText: { fontSize: 12, fontWeight: '600', color: colors.dark.textMuted },
  pulseChipTextOn: { color: colors.primary.teal },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 15, color: colors.dark.text, paddingVertical: 8 },
  center: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { color: colors.dark.textMuted, fontSize: 14, textAlign: 'center', paddingHorizontal: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dark.border,
  },
  rowOn: { backgroundColor: 'rgba(20,184,166,0.08)' },
  thumb: { width: 48, height: 48, borderRadius: 10 },
  thumbPh: {
    backgroundColor: colors.dark.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14, fontWeight: '700', color: colors.dark.text },
  rowMeta: { fontSize: 12, color: colors.dark.textMuted, marginTop: 2 },
  uploadPanel: { paddingVertical: 8, gap: 12 },
  uploadIntro: {
    fontSize: 13,
    color: colors.dark.textMuted,
    lineHeight: 19,
    marginBottom: 4,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  uploadBtnTitle: { fontSize: 15, fontWeight: '800', color: colors.dark.text },
  uploadBtnSub: { fontSize: 12, color: colors.dark.textMuted, marginTop: 2 },
  uploadError: { fontSize: 12, color: '#F87171', textAlign: 'center' },
});
