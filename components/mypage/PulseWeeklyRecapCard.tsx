import React, { useCallback, useMemo } from 'react';

import {

  ActivityIndicator,

  Alert,

  Image,

  Pressable,

  StyleSheet,

  Text,

  View,

} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { LinearGradient } from 'expo-linear-gradient';

import { useRouter } from 'expo-router';

import {

  buildPulseSnapshot,

  PULSE_SNAPSHOT_ACTION_LABELS,

  PULSE_SNAPSHOT_EMPTY_ACTIONS,

  type PulseSnapshotActionKey,

  type PulseSnapshotHero,

} from '@/lib/pulseSnapshot';

import { pushPostViewer } from '@/lib/postViewerRoute';

import { postsService } from '@/services/supabase';

import { PVSectionHeader } from '@/components/pv/PVSectionHeader';

import { usePulseWeeklyRecap } from '@/hooks/useQueries';

import type { ProfileUpdate, UserProfile } from '@/types';

import { borderRadius, colors, pulseverse, rhythm, typography } from '@/theme';

import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';

import { getSectionTextStyles, getSoftCardStyle } from '@/theme/appThemeSemantics';

import { isLightAppThemeKey } from '@/theme/appThemes';



type Props = {

  user: UserProfile;

  profileUpdates?: ProfileUpdate[];

  isOwner: boolean;

  onScrollToTodaysPulse?: () => void;

  onScrollToPulseBoard?: () => void;

  onScrollToMediaHub?: () => void;

  onFeatureMomentHint?: () => void;

};



const PULSE_SNAPSHOT_ACTION_HINTS: Partial<Record<PulseSnapshotActionKey, string>> = {

  review_shoutouts: 'See what people left on your board.',

  update_todays_pulse: 'Keep your profile fresh.',

  feature_moment: 'Highlight your best update at the top.',

  feature_hero: 'Pin your top engagement this week.',

  create_update: 'Share something new on your Pulse.',

  browse_media: 'Review your latest videos and photos.',

};



async function openHeroTarget(

  router: ReturnType<typeof useRouter>,

  hero: PulseSnapshotHero,

) {

  if (hero.kind === 'profile_update') {

    router.push(`/my-pulse/${hero.id}` as never);

    return;

  }

  try {

    const post = await postsService.getById(hero.id);

    if (post) {

      pushPostViewer(router, post);

      return;

    }

  } catch {

    /* fall through */

  }

  router.push(`/post/${hero.id}` as never);

}



function actionIcon(key: PulseSnapshotActionKey): keyof typeof Ionicons.glyphMap {

  const map: Record<PulseSnapshotActionKey, keyof typeof Ionicons.glyphMap> = {

    review_shoutouts: 'megaphone-outline',

    update_todays_pulse: 'pulse',

    feature_moment: 'pin-outline',

    feature_hero: 'sparkles',

    create_update: 'create-outline',

    browse_media: 'images-outline',

  };

  return map[key];

}



function SnapshotInsightRow({

  title,

  subtitle,

  icon,

  iconColor,

  onPress,

  rowStyle,

  titleStyle,

  subtitleStyle,

  chevronColor,

  showDivider,

  dividerStyle,

}: {

  title: string;

  subtitle?: string;

  icon: keyof typeof Ionicons.glyphMap;

  iconColor: string;

  onPress?: () => void;

  rowStyle?: object;

  titleStyle?: object;

  subtitleStyle?: object;

  chevronColor?: string;

  showDivider?: boolean;

  dividerStyle?: object;

}) {

  const content = (

    <>

      <View style={[styles.insightIconChip, { backgroundColor: `${iconColor}18` }]}>

        <Ionicons name={icon} size={16} color={iconColor} />

      </View>

      <View style={styles.insightCopy}>

        <Text style={[styles.insightTitle, titleStyle]} numberOfLines={2}>

          {title}

        </Text>

        {subtitle ? (

          <Text style={[styles.insightSubtitle, subtitleStyle]} numberOfLines={2}>

            {subtitle}

          </Text>

        ) : null}

      </View>

      {onPress ? (

        <Ionicons name="chevron-forward" size={16} color={chevronColor ?? colors.dark.textMuted} />

      ) : null}

    </>

  );



  if (!onPress) {

    return (

      <View
        style={[
          styles.insightRow,
          rowStyle,
          showDivider && [styles.insightRowDivider, dividerStyle],
        ]}
      >

        {content}

      </View>

    );

  }



  return (

    <Pressable

      onPress={onPress}

      style={({ pressed }) => [

        styles.insightRow,

        rowStyle,

        showDivider && [styles.insightRowDivider, dividerStyle],

        pressed && styles.rowPressed,

      ]}

      accessibilityRole="button"

    >

      {content}

    </Pressable>

  );

}



export function PulseWeeklyRecapCard({

  user,

  profileUpdates,

  isOwner,

  onScrollToTodaysPulse,

  onScrollToPulseBoard,

  onScrollToMediaHub,

  onFeatureMomentHint,

}: Props) {

  const router = useRouter();

  const theme = useMyPulseSurfaceTheme();

  const light = isLightAppThemeKey(theme.key);

  const sectionText = getSectionTextStyles(theme);

  const themeStyles = useMemo(() => {

    const soft = getSoftCardStyle(theme);

    const dashboardShell = light

      ? { ...soft, backgroundColor: theme.card, padding: rhythm.cardPaddingSmall, gap: rhythm.cardPaddingSmall }

      : {

          backgroundColor: 'rgba(8,14,28,0.48)',

          borderRadius: borderRadius.lg,

          borderWidth: 1,

          borderColor: 'rgba(120,180,255,0.14)',

          padding: rhythm.cardPaddingSmall,

          gap: rhythm.cardPaddingSmall,

        };



    const groupedCard = light

      ? {

          ...soft,

          backgroundColor: theme.cardAlt,

          borderRadius: borderRadius.lg,

          overflow: 'hidden' as const,

        }

      : {

          backgroundColor: 'rgba(8,14,28,0.35)',

          borderRadius: borderRadius.lg,

          borderWidth: 1,

          borderColor: 'rgba(34,211,238,0.12)',

          overflow: 'hidden' as const,

        };



    const heroCard = light

      ? { ...soft, backgroundColor: theme.cardAlt, borderColor: theme.semantics.softCardBorder }

      : {

          borderRadius: borderRadius.lg,

          borderWidth: 1,

          borderColor: 'rgba(34,211,238,0.22)',

          overflow: 'hidden' as const,

        };



    const statCard = light

      ? {

          ...soft,

          flex: 1,

          alignItems: 'center' as const,

          paddingVertical: rhythm.cardPaddingSmall,

          paddingHorizontal: rhythm.cardPaddingSmall - 2,

          borderRadius: borderRadius.md,

        }

      : {

          flex: 1,

          alignItems: 'center' as const,

          paddingVertical: rhythm.cardPaddingSmall,

          paddingHorizontal: rhythm.cardPaddingSmall - 2,

          borderRadius: borderRadius.md,

          backgroundColor: 'rgba(8,14,28,0.5)',

          borderWidth: 1,

          borderColor: 'rgba(120,180,255,0.12)',

        };



    const rowTitle = light ? { color: theme.text } : { color: colors.dark.text };

    const rowSubtitle = light ? { color: theme.textMuted } : { color: colors.dark.textMuted };

    const sectionLabel = light ? { color: sectionText.meta.color } : { color: colors.dark.textMuted };

    const chevron = light ? theme.textMuted : colors.dark.textMuted;



    return {

      dashboardShell,

      groupedCard,

      heroCard,

      statCard,

      statValue: light ? { color: theme.text } : { color: colors.dark.text },

      statLabel: light ? { color: theme.textMuted } : { color: colors.dark.textMuted },

      sectionLabel,

      rowTitle,

      rowSubtitle,

      chevron,

      rowDivider: light
        ? { borderBottomColor: theme.semantics.sectionDivider }
        : { borderBottomColor: 'rgba(120,180,255,0.12)' },

      emptyTitle: light ? { color: theme.text } : undefined,

      emptySub: light ? { color: theme.textMuted } : undefined,

      emptyPill: light ? soft : undefined,

      emptyPillText: light ? { color: theme.primary } : undefined,

      heroKicker: light ? { color: theme.primary } : undefined,

      heroReason: light ? { color: theme.textMuted } : undefined,

      heroLabel: light ? { color: theme.text } : undefined,

      heroMetric: light ? { color: theme.primary } : undefined,

    };

  }, [light, sectionText.meta.color, theme]);



  const { data: recap, isLoading, isError } = usePulseWeeklyRecap(user.id, isOwner);



  const snapshot = useMemo(() => {

    if (!recap) return null;

    return buildPulseSnapshot(recap, user, profileUpdates);

  }, [recap, user, profileUpdates]);



  const runAction = useCallback(

    (key: PulseSnapshotActionKey) => {

      switch (key) {

        case 'review_shoutouts':

          onScrollToPulseBoard?.();

          break;

        case 'update_todays_pulse':

          onScrollToTodaysPulse?.();

          break;

        case 'feature_moment':

        case 'feature_hero':

          onFeatureMomentHint?.();

          break;

        case 'create_update':

          router.push('/create/my-pulse/thought' as never);

          break;

        case 'browse_media':

          onScrollToMediaHub?.();

          break;

        default:

          break;

      }

    },

    [

      onFeatureMomentHint,

      onScrollToMediaHub,

      onScrollToPulseBoard,

      onScrollToTodaysPulse,

      router,

    ],

  );



  const openHero = useCallback(() => {

    if (!snapshot?.hero) return;

    void openHeroTarget(router, snapshot.hero);

  }, [router, snapshot?.hero]);



  if (!isOwner) return null;



  return (

    <View style={styles.root}>

      <PVSectionHeader

        title="Pulse Snapshot"

        subtitle="Private insights to help keep your page active."

      />



      {isLoading ? (

        <View style={styles.loadingRow}>

          <ActivityIndicator color={pulseverse.electric} />

        </View>

      ) : isError ? (

        <View style={styles.emptyBlock}>

          <Text style={[styles.emptyTitle, themeStyles.emptyTitle]}>

            Pulse Snapshot is temporarily unavailable.

          </Text>

          <Text style={[styles.emptySub, themeStyles.emptySub]}>

            Try updating Today&apos;s Pulse, adding a Featured Moment, or posting something new.

          </Text>

          <View style={styles.emptyActions}>

            {PULSE_SNAPSHOT_EMPTY_ACTIONS.map((key) => (

              <Pressable

                key={key}

                onPress={() => runAction(key)}

                style={({ pressed }) => [

                  styles.emptyPill,

                  themeStyles.emptyPill,

                  pressed && styles.pillPressed,

                ]}

              >

                <Text style={[styles.emptyPillText, themeStyles.emptyPillText]}>

                  {PULSE_SNAPSHOT_ACTION_LABELS[key]}

                </Text>

              </Pressable>

            ))}

          </View>

        </View>

      ) : !recap || !snapshot ? (

        <View style={styles.emptyBlock}>

          <Text style={[styles.emptyTitle, themeStyles.emptyTitle]}>

            Your Pulse Snapshot will appear as people interact with your page.

          </Text>

          <Text style={[styles.emptySub, themeStyles.emptySub]}>

            Try updating Today&apos;s Pulse, adding a Featured Moment, or posting something new.

          </Text>

        </View>

      ) : snapshot.isEmpty ? (

        <View style={styles.emptyBlock}>

          <View style={styles.emptyIconWrap}>

            <Ionicons name="analytics-outline" size={20} color={pulseverse.electricSoft} />

          </View>

          <Text style={[styles.emptyTitle, themeStyles.emptyTitle]}>

            {snapshot.emptyStateActions.length === 0

              ? "You're all caught up this week."

              : 'Your Pulse Snapshot will appear as people interact with your page.'}

          </Text>

          <Text style={[styles.emptySub, themeStyles.emptySub]}>

            {snapshot.emptyStateActions.length === 0

              ? 'Your page setup looks good. New activity and insights will show up here as people engage.'

              : 'Finish the items below to keep your page sharp.'}

          </Text>

          {snapshot.emptyStateActions.length > 0 ? (

            <View style={styles.emptyActions}>

              {snapshot.emptyStateActions.map((key) => (

                <Pressable

                  key={key}

                  onPress={() => runAction(key)}

                  style={({ pressed }) => [

                    styles.emptyPill,

                    themeStyles.emptyPill,

                    pressed && styles.pillPressed,

                  ]}

                >

                  <Text style={[styles.emptyPillText, themeStyles.emptyPillText]}>

                    {PULSE_SNAPSHOT_ACTION_LABELS[key]}

                  </Text>

                </Pressable>

              ))}

            </View>

          ) : null}

        </View>

      ) : (

        <View style={themeStyles.dashboardShell}>

          {snapshot.hero ? (

            <Pressable

              onPress={() => void openHero()}

              style={({ pressed }) => [

                styles.heroCard,

                themeStyles.heroCard,

                pressed && styles.rowPressed,

              ]}

              accessibilityRole="button"

              accessibilityLabel={`Top moment. ${snapshot.hero.reason} View.`}

            >

              {light ? (

                <View style={styles.heroInner}>

                  {snapshot.hero.thumbnailUrl ? (

                    <Image

                      source={{ uri: snapshot.hero.thumbnailUrl }}

                      style={styles.heroThumb}

                      resizeMode="cover"

                    />

                  ) : (

                    <View style={[styles.heroThumbFallback, { backgroundColor: `${theme.primary}18` }]}>

                      <Ionicons name="sparkles" size={18} color={theme.primary} />

                    </View>

                  )}

                  <View style={styles.heroCopy}>

                    <Text style={[styles.heroKicker, themeStyles.heroKicker]}>

                      Top moment this week

                    </Text>

                    <Text style={[styles.heroReason, themeStyles.heroReason]} numberOfLines={1}>

                      {snapshot.hero.reason}

                    </Text>

                    <Text style={[styles.heroLabel, themeStyles.heroLabel]} numberOfLines={1}>

                      {snapshot.hero.label}

                    </Text>

                    <Text style={[styles.heroMetric, themeStyles.heroMetric]}>

                      {snapshot.hero.metricLabel}

                    </Text>

                  </View>

                  <View style={[styles.viewPill, { backgroundColor: theme.primary }]}>

                    <Text style={styles.viewPillText}>View</Text>

                    <Ionicons name="arrow-forward" size={14} color={theme.semantics.onPrimary} />

                  </View>

                </View>

              ) : (

                <LinearGradient

                  colors={['rgba(34,211,238,0.14)', 'rgba(8,14,28,0.72)']}

                  start={{ x: 0, y: 0 }}

                  end={{ x: 1, y: 1 }}

                  style={styles.heroInner}

                >

                  {snapshot.hero.thumbnailUrl ? (

                    <Image

                      source={{ uri: snapshot.hero.thumbnailUrl }}

                      style={styles.heroThumb}

                      resizeMode="cover"

                    />

                  ) : (

                    <View style={styles.heroThumbFallback}>

                      <Ionicons name="sparkles" size={18} color={pulseverse.electric} />

                    </View>

                  )}

                  <View style={styles.heroCopy}>

                    <Text style={styles.heroKicker}>Top moment this week</Text>

                    <Text style={styles.heroReason} numberOfLines={1}>

                      {snapshot.hero.reason}

                    </Text>

                    <Text style={styles.heroLabel} numberOfLines={1}>

                      {snapshot.hero.label}

                    </Text>

                    <Text style={styles.heroMetric}>{snapshot.hero.metricLabel}</Text>

                  </View>

                  <View style={styles.viewPill}>

                    <Text style={styles.viewPillText}>View</Text>

                    <Ionicons name="arrow-forward" size={14} color="#021627" />

                  </View>

                </LinearGradient>

              )}

            </Pressable>

          ) : null}



          {snapshot.activity.length > 0 ? (

            <View style={styles.statsRow}>

              {snapshot.activity.map((metric) => (

                <View key={metric.key} style={themeStyles.statCard}>

                  <Text style={[styles.statValue, themeStyles.statValue]}>{metric.value}</Text>

                  <Text style={[styles.statLabel, themeStyles.statLabel]}>{metric.label}</Text>

                </View>

              ))}

            </View>

          ) : null}



          {snapshot.attention.length > 0 ? (

            <View style={styles.sectionBlock}>

              <Text style={[styles.sectionTitle, themeStyles.sectionLabel]}>Needs attention</Text>

              <View style={themeStyles.groupedCard}>

                {snapshot.attention.map((item, index) => {

                  const onPress =

                    item.key === 'review_shoutouts'

                      ? () => runAction('review_shoutouts')

                      : item.key === 'update_todays_pulse'

                        ? () => runAction('update_todays_pulse')

                        : item.key === 'feature_moment'

                          ? () => runAction('feature_moment')

                          : item.key === 'new_media'

                            ? () => runAction('browse_media')

                            : undefined;



                  return (

                    <SnapshotInsightRow

                      key={item.key}

                      title={item.message}

                      icon="alert-circle-outline"

                      iconColor={pulseverse.hubTilePurple}

                      onPress={onPress}

                      titleStyle={themeStyles.rowTitle}

                      chevronColor={themeStyles.chevron}

                      showDivider={index < snapshot.attention.length - 1}

                      dividerStyle={themeStyles.rowDivider}

                    />

                  );

                })}

              </View>

            </View>

          ) : null}



          {snapshot.suggestedActions.length > 0 ? (

            <View style={styles.sectionBlock}>

              <Text style={[styles.sectionTitle, themeStyles.sectionLabel]}>Suggested next move</Text>

              <View style={themeStyles.groupedCard}>

                {snapshot.suggestedActions.map((key, index) => (

                  <SnapshotInsightRow

                    key={key}

                    title={PULSE_SNAPSHOT_ACTION_LABELS[key]}

                    subtitle={PULSE_SNAPSHOT_ACTION_HINTS[key]}

                    icon={actionIcon(key)}

                    iconColor={light ? theme.primary : pulseverse.electricSoft}

                    onPress={() => runAction(key)}

                    titleStyle={themeStyles.rowTitle}

                    subtitleStyle={themeStyles.rowSubtitle}

                    chevronColor={themeStyles.chevron}

                    showDivider={index < snapshot.suggestedActions.length - 1}

                    dividerStyle={themeStyles.rowDivider}

                  />

                ))}

              </View>

            </View>

          ) : null}

        </View>

      )}

    </View>

  );

}



export function pulseWeeklyRecapFeatureHint() {

  Alert.alert(

    'Featured Moment',

    'Open the ⋮ menu on any My Pulse update and choose “Feature on your Pulse” to highlight one post at the top.',

    [{ text: 'Got it', style: 'default' }],

  );

}



const styles = StyleSheet.create({

  root: { width: '100%', gap: rhythm.myPulseSectionGap - 4 },

  loadingRow: { paddingVertical: rhythm.cardPaddingLarge, alignItems: 'center' },

  emptyBlock: {

    alignItems: 'center',

    gap: rhythm.cardPaddingSmall,

    paddingVertical: rhythm.cardPaddingSmall,

  },

  emptyIconWrap: {

    width: 44,

    height: 44,

    borderRadius: 22,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: 'rgba(34,211,238,0.1)',

    borderWidth: 1,

    borderColor: 'rgba(34,211,238,0.22)',

  },

  emptyTitle: {

    ...typography.bodySmall,

    color: colors.dark.text,

    textAlign: 'center',

    lineHeight: 21,

    maxWidth: 300,

  },

  emptySub: {

    ...typography.caption,

    color: colors.dark.textMuted,

    textAlign: 'center',

    lineHeight: 18,

    maxWidth: 290,

  },

  emptyActions: {

    flexDirection: 'row',

    flexWrap: 'wrap',

    justifyContent: 'center',

    gap: rhythm.cardPaddingSmall,

    marginTop: rhythm.cardPaddingSmall,

  },

  emptyPill: {

    paddingHorizontal: rhythm.myPulsePanelPadding,

    paddingVertical: rhythm.cardPaddingSmall,

    borderRadius: borderRadius.pill,

    borderWidth: 1,

    borderColor: 'rgba(34,211,238,0.35)',

    backgroundColor: 'rgba(8,14,28,0.55)',

  },

  emptyPillText: {

    ...typography.label,

    fontSize: 12,

    color: pulseverse.electricSoft,

    fontWeight: '600',

  },

  pillPressed: { opacity: 0.86 },

  heroCard: {

    borderRadius: borderRadius.lg,

    overflow: 'hidden',

  },

  heroInner: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: rhythm.cardPaddingSmall,

    padding: rhythm.cardPaddingSmall,

  },

  heroThumb: {

    width: 52,

    height: 52,

    borderRadius: borderRadius.md,

    backgroundColor: colors.dark.surface,

  },

  heroThumbFallback: {

    width: 52,

    height: 52,

    borderRadius: borderRadius.md,

    alignItems: 'center',

    justifyContent: 'center',

    backgroundColor: 'rgba(34,211,238,0.12)',

  },

  heroCopy: { flex: 1, minWidth: 0, gap: 1 },

  heroKicker: {

    ...typography.caption,

    fontSize: 10,

    fontWeight: '800',

    letterSpacing: 0.65,

    textTransform: 'uppercase',

    color: pulseverse.electricSoft,

  },

  heroReason: {

    ...typography.caption,

    color: colors.dark.textSecondary,

    lineHeight: 15,

  },

  heroLabel: {

    ...typography.label,

    color: colors.dark.text,

    fontWeight: '700',

    marginTop: 1,

  },

  heroMetric: {

    ...typography.caption,

    color: pulseverse.hubTilePurple,

    fontWeight: '700',

  },

  viewPill: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: 4,

    paddingHorizontal: 10,

    paddingVertical: 7,

    borderRadius: borderRadius.pill,

    backgroundColor: pulseverse.electric,

  },

  viewPillText: {

    ...typography.caption,

    fontWeight: '800',

    color: '#021627',

  },

  statsRow: {

    flexDirection: 'row',

    gap: rhythm.cardPaddingSmall - 2,

  },

  statValue: {

    ...typography.label,

    fontSize: 17,

    fontWeight: '800',

    color: colors.dark.text,

  },

  statLabel: {

    ...typography.caption,

    color: colors.dark.textMuted,

    marginTop: 2,

    textAlign: 'center',

  },

  sectionBlock: {

    gap: 6,

  },

  sectionTitle: {

    ...typography.caption,

    fontWeight: '700',

    letterSpacing: 0.45,

    textTransform: 'uppercase',

    color: colors.dark.textMuted,

    paddingHorizontal: 2,

  },

  insightRow: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: rhythm.cardPaddingSmall,

    paddingVertical: 11,

    paddingHorizontal: rhythm.cardPaddingSmall,

  },

  insightRowDivider: {

    borderBottomWidth: StyleSheet.hairlineWidth,

    borderBottomColor: 'rgba(120,180,255,0.12)',

  },

  insightIconChip: {

    width: 32,

    height: 32,

    borderRadius: 16,

    alignItems: 'center',

    justifyContent: 'center',

  },

  insightCopy: {

    flex: 1,

    minWidth: 0,

    gap: 2,

  },

  insightTitle: {

    ...typography.bodySmall,

    color: colors.dark.text,

    fontWeight: '600',

    lineHeight: 19,

  },

  insightSubtitle: {

    ...typography.caption,

    color: colors.dark.textMuted,

    lineHeight: 16,

  },

  rowPressed: { opacity: 0.9 },

});


