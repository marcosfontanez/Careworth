import { supabase } from './supabase';

type EventName =
  | 'app_open'
  | 'screen_view'
  | 'sign_up'
  | 'sign_in'
  | 'sign_out'
  | 'post_created'
  | 'post_edited'
  | 'post_liked'
  | 'post_saved'
  | 'post_shared'
  | 'post_pinned_to_my_pulse'
  | 'post_media_download_raw'
  | 'media_export_start'
  | 'media_export_complete'
  | 'media_export_fail'
  | 'comment_created'
  | 'comment_deleted'
  | 'comment_edited'
  | 'community_joined'
  | 'community_left'
  | 'profile_viewed'
  | 'tier_shared'
  | 'search_performed'
  | 'notification_tapped'
  | 'report_submitted'
  | 'shop_opened'
  | 'shop_tab_viewed'
  | 'shop_retired_borders_viewed'
  | 'border_viewed'
  | 'border_purchase_started'
  | 'border_purchase_recipient_self'
  | 'border_purchase_recipient_gift'
  | 'border_purchase_completed'
  | 'border_diamond_unlock_started'
  | 'border_diamond_unlock_completed'
  | 'border_gift_started'
  | 'border_gift_completed'
  | 'team_border_gift_opened'
  | 'spark_pack_purchase_started'
  | 'spark_pack_purchase_completed'
  | 'gift_sent'
  | 'gift_sender_return_nav'
  | 'insufficient_sparks_prompt_shown'
  | 'reward_toast_opened'
  | 'reward_toast_dismissed'
  | 'reward_reveal_opened'
  | 'reward_reveal_closed'
  | 'reward_reveal_cta'
  | 'live_tab_viewed'
  | 'live_stream_created'
  | 'live_stream_started'
  | 'live_stream_joined'
  | 'live_pulse_tap'
  | 'live_stream_watch_failed'
  | 'live_gift_opened'
  | 'live_gift_sent'
  | 'scheduled_live_created'
  | 'reminder_clicked'
  | 'live_stream_ended'
  | 'onboarding_step'
  | 'onboarding_complete'
  | 'onboarding_skip'
  | 'creator_add_sound_opened'
  | 'creator_sound_selected'
  | 'creator_sound_removed'
  | 'creator_upload_sound_credit_saved'
  | 'creator_post_published_with_sound'
  | 'feed_photo_sound_played'
  | 'feed_sound_tapped'
  | 'sound_detail_opened'
  | 'sound_preview_played'
  | 'use_this_sound_tapped'
  | 'creator_opened_with_preselected_sound'
  | 'post_published_with_reused_sound';

class AnalyticsService {
  private userId: string | null = null;
  private queue: { event_name: string; event_data: any; screen?: string }[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  setUser(userId: string | null) {
    this.userId = userId;
  }

  track(eventName: EventName, data?: Record<string, unknown>, screen?: string) {
    this.queue.push({
      event_name: eventName,
      event_data: data ?? {},
      screen,
    });

    if (!this.flushTimer) {
      this.flushTimer = setTimeout(() => this.flush(), 6500);
    }

    if (this.queue.length >= 16) {
      this.flush();
    }
  }

  async flush() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    if (!this.userId || this.queue.length === 0) return;

    const events = this.queue.splice(0);
    const rows = events.map((e) => ({
      user_id: this.userId!,
      ...e,
    }));

    const { error } = await supabase.from('analytics_events').insert(rows);
    if (error) {
      if (__DEV__) console.warn('[analytics] flush failed:', error.message);
      this.queue.unshift(...events);
    }
  }

  screenView(screenName: string) {
    this.track('screen_view', { screen_name: screenName }, screenName);
  }
}

export const analytics = new AnalyticsService();
