-- REVIEW-ONLY SOURCE: generated from the isolated main-based schema.
-- Do not apply until the target database identity and existing schema are
-- independently verified and an operator approves the migration plan.
CREATE TABLE "communities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"community_type" text NOT NULL,
	"category" text NOT NULL,
	"topics" text[] DEFAULT '{}'::text[] NOT NULL,
	"guidelines" text[] DEFAULT '{}'::text[] NOT NULL,
	"visibility" text DEFAULT 'public' NOT NULL,
	"join_policy" text DEFAULT 'open' NOT NULL,
	"approval_status" text DEFAULT 'pending' NOT NULL,
	"verification_status" text DEFAULT 'not_required' NOT NULL,
	"owner_user_id" text NOT NULL,
	"approved_by_user_id" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "communities_type_check" CHECK ("communities"."community_type" in ('individual', 'organization', 'temple', 'group')),
	CONSTRAINT "communities_visibility_check" CHECK ("communities"."visibility" in ('public', 'unlisted', 'private')),
	CONSTRAINT "communities_join_policy_check" CHECK ("communities"."join_policy" in ('open', 'approval')),
	CONSTRAINT "communities_approval_status_check" CHECK ("communities"."approval_status" in ('pending', 'approved', 'rejected', 'suspended', 'withdrawn')),
	CONSTRAINT "communities_verification_status_check" CHECK ("communities"."verification_status" in ('not_required', 'pending', 'verified', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "community_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"blocker_user_id" text NOT NULL,
	"blocked_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_blocks_not_self_check" CHECK ("community_blocks"."blocker_user_id" <> "community_blocks"."blocked_user_id")
);
--> statement-breakpoint
CREATE TABLE "community_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"author_user_id" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_comments_status_check" CHECK ("community_comments"."status" in ('published', 'hidden', 'removed'))
);
--> statement-breakpoint
CREATE TABLE "community_follows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"community_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "community_join_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"community_id" uuid NOT NULL,
	"requester_user_id" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_join_requests_status_check" CHECK ("community_join_requests"."status" in ('pending', 'approved', 'declined', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "community_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"community_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_memberships_role_check" CHECK ("community_memberships"."role" in ('member', 'moderator'))
);
--> statement-breakpoint
CREATE TABLE "community_moderation_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" text NOT NULL,
	"community_id" uuid,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"action" text NOT NULL,
	"reason" text NOT NULL,
	"changes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "community_platform_admins" (
	"user_id" text PRIMARY KEY NOT NULL,
	"granted_by_user_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "community_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"community_id" uuid NOT NULL,
	"author_user_id" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"external_url" text,
	"status" text DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_posts_status_check" CHECK ("community_posts"."status" in ('published', 'hidden', 'removed', 'deleted'))
);
--> statement-breakpoint
CREATE TABLE "community_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"display_name" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"visibility" text DEFAULT 'private' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_profiles_visibility_check" CHECK ("community_profiles"."visibility" in ('public', 'private'))
);
--> statement-breakpoint
CREATE TABLE "community_reactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"reaction" text DEFAULT 'appreciate' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_reactions_kind_check" CHECK ("community_reactions"."reaction" = 'appreciate')
);
--> statement-breakpoint
CREATE TABLE "community_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_user_id" text NOT NULL,
	"community_id" uuid,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"reason" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "community_reports_target_type_check" CHECK ("community_reports"."target_type" in ('profile', 'community', 'post', 'comment')),
	CONSTRAINT "community_reports_status_check" CHECK ("community_reports"."status" in ('open', 'reviewing', 'resolved', 'dismissed'))
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distribution_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"actor_user_id" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "satsang_distribution_approvals_decision_check" CHECK ("satsang_distribution_approvals"."decision" in ('approved', 'rejected')),
	CONSTRAINT "satsang_distribution_approvals_reason_check" CHECK (length(btrim("satsang_distribution_approvals"."reason")) between 3 and 500)
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"destination_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" text NOT NULL,
	"evidence" text DEFAULT 'none' NOT NULL,
	"result_code" text,
	"idempotency_key" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "satsang_distribution_attempts_platform_check" CHECK ("satsang_distribution_attempts"."platform" in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')),
	CONSTRAINT "satsang_distribution_attempts_status_check" CHECK ("satsang_distribution_attempts"."status" in ('sending', 'accepted', 'delivered', 'failed', 'needs_review')),
	CONSTRAINT "satsang_distribution_attempts_evidence_check" CHECK ("satsang_distribution_attempts"."evidence" in ('none', 'fake_acceptance', 'fake_failure', 'provider_acceptance', 'provider_delivery', 'provider_failure')),
	CONSTRAINT "satsang_distribution_attempts_delivery_evidence_check" CHECK ("satsang_distribution_attempts"."status" <> 'delivered' or "satsang_distribution_attempts"."evidence" = 'provider_delivery'),
	CONSTRAINT "satsang_distribution_attempts_fake_truth_check" CHECK ("satsang_distribution_attempts"."evidence" not in ('fake_acceptance', 'fake_failure')
      or "satsang_distribution_attempts"."status" in ('accepted', 'failed')),
	CONSTRAINT "satsang_distribution_attempts_attempt_number_check" CHECK ("satsang_distribution_attempts"."attempt_number" between 1 and 3),
	CONSTRAINT "satsang_distribution_attempts_result_code_check" CHECK ("satsang_distribution_attempts"."result_code" is null or "satsang_distribution_attempts"."result_code" ~ '^[a-z0-9_-]{1,80}$'),
	CONSTRAINT "satsang_distribution_attempts_completed_check" CHECK (("satsang_distribution_attempts"."status" = 'sending' and "satsang_distribution_attempts"."completed_at" is null)
      or ("satsang_distribution_attempts"."status" <> 'sending' and "satsang_distribution_attempts"."completed_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distribution_id" uuid NOT NULL,
	"actor_user_id" text NOT NULL,
	"action" text NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "satsang_distribution_audit_action_check" CHECK ("satsang_distribution_audit_events"."action" in ('created', 'updated', 'submitted', 'approved', 'rejected', 'scheduled', 'cancelled', 'test_dispatch_started', 'test_dispatch_completed', 'retry_requested', 'test_dispatch_needs_review'))
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_destinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distribution_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"last_result_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "satsang_distribution_destinations_platform_check" CHECK ("satsang_distribution_destinations"."platform" in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')),
	CONSTRAINT "satsang_distribution_destinations_status_check" CHECK ("satsang_distribution_destinations"."status" in ('draft', 'pending_approval', 'approved', 'rejected', 'scheduled', 'queued', 'sending', 'accepted', 'delivered', 'failed', 'cancelled', 'needs_review')),
	CONSTRAINT "satsang_distribution_destinations_result_code_check" CHECK ("satsang_distribution_destinations"."last_result_code" is null or "satsang_distribution_destinations"."last_result_code" ~ '^[a-z0-9_-]{1,80}$')
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distribution_id" uuid NOT NULL,
	"destination_id" uuid NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	"lease_expires_at" timestamp with time zone,
	CONSTRAINT "satsang_distribution_jobs_status_check" CHECK ("satsang_distribution_jobs"."status" in ('scheduled', 'queued', 'sending', 'accepted', 'failed', 'cancelled', 'needs_review')),
	CONSTRAINT "satsang_distribution_jobs_attempt_count_check" CHECK ("satsang_distribution_jobs"."attempt_count" between 0 and 3),
	CONSTRAINT "satsang_distribution_jobs_idempotency_check" CHECK (length("satsang_distribution_jobs"."idempotency_key") between 1 and 160),
	CONSTRAINT "satsang_distribution_jobs_lease_check" CHECK ("satsang_distribution_jobs"."lease_expires_at" is null or "satsang_distribution_jobs"."status" = 'sending'),
	CONSTRAINT "satsang_distribution_jobs_cancelled_check" CHECK (("satsang_distribution_jobs"."status" = 'cancelled' and "satsang_distribution_jobs"."cancelled_at" is not null)
      or ("satsang_distribution_jobs"."status" <> 'cancelled' and "satsang_distribution_jobs"."cancelled_at" is null))
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_by_user_id" text NOT NULL,
	"updated_by_user_id" text NOT NULL,
	"content_version" integer DEFAULT 1 NOT NULL,
	"content_hash" text,
	"scheduled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "satsang_distribution_posts_title_check" CHECK (length(btrim("satsang_distribution_posts"."title")) between 1 and 120),
	CONSTRAINT "satsang_distribution_posts_body_check" CHECK (length(btrim("satsang_distribution_posts"."body")) between 1 and 1200),
	CONSTRAINT "satsang_distribution_posts_content_version_check" CHECK ("satsang_distribution_posts"."content_version" >= 1),
	CONSTRAINT "satsang_distribution_posts_content_hash_check" CHECK ("satsang_distribution_posts"."content_hash" is null or "satsang_distribution_posts"."content_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "satsang_distribution_posts_status_check" CHECK ("satsang_distribution_posts"."status" in ('draft', 'pending_approval', 'approved', 'rejected', 'scheduled', 'queued', 'sending', 'accepted', 'delivered', 'failed', 'cancelled', 'needs_review')),
	CONSTRAINT "satsang_distribution_posts_schedule_state_check" CHECK (("satsang_distribution_posts"."status" = 'scheduled' and "satsang_distribution_posts"."scheduled_at" is not null)
      or ("satsang_distribution_posts"."status" <> 'scheduled'))
);
--> statement-breakpoint
CREATE TABLE "satsang_distribution_provider_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distribution_id" uuid NOT NULL,
	"destination_id" uuid NOT NULL,
	"attempt_id" uuid,
	"platform" text NOT NULL,
	"event_type" text NOT NULL,
	"status" text NOT NULL,
	"evidence" text NOT NULL,
	"event_fingerprint" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "satsang_distribution_provider_events_platform_check" CHECK ("satsang_distribution_provider_events"."platform" in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')),
	CONSTRAINT "satsang_distribution_provider_events_status_check" CHECK ("satsang_distribution_provider_events"."status" in ('accepted', 'delivered', 'failed', 'needs_review')),
	CONSTRAINT "satsang_distribution_provider_events_evidence_check" CHECK ("satsang_distribution_provider_events"."evidence" in ('fake_acceptance', 'fake_failure', 'provider_acceptance', 'provider_delivery', 'provider_failure')),
	CONSTRAINT "satsang_distribution_provider_events_truth_check" CHECK (("satsang_distribution_provider_events"."status" <> 'delivered' or "satsang_distribution_provider_events"."evidence" = 'provider_delivery')
      and ("satsang_distribution_provider_events"."evidence" not in ('fake_acceptance', 'fake_failure') or "satsang_distribution_provider_events"."status" in ('accepted', 'failed'))),
	CONSTRAINT "satsang_distribution_provider_events_fingerprint_check" CHECK ("satsang_distribution_provider_events"."event_fingerprint" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "community_comments" ADD CONSTRAINT "community_comments_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_follows" ADD CONSTRAINT "community_follows_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_join_requests" ADD CONSTRAINT "community_join_requests_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_memberships" ADD CONSTRAINT "community_memberships_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_moderation_actions" ADD CONSTRAINT "community_moderation_actions_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_posts" ADD CONSTRAINT "community_posts_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_reactions" ADD CONSTRAINT "community_reactions_post_id_community_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_reports" ADD CONSTRAINT "community_reports_community_id_communities_id_fk" FOREIGN KEY ("community_id") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_approvals" ADD CONSTRAINT "satsang_distribution_approvals_distribution_id_satsang_distribution_posts_id_fk" FOREIGN KEY ("distribution_id") REFERENCES "public"."satsang_distribution_posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_attempts" ADD CONSTRAINT "satsang_distribution_attempts_job_id_satsang_distribution_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."satsang_distribution_jobs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_attempts" ADD CONSTRAINT "satsang_distribution_attempts_destination_id_satsang_distribution_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."satsang_distribution_destinations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_audit_events" ADD CONSTRAINT "satsang_distribution_audit_events_distribution_id_satsang_distribution_posts_id_fk" FOREIGN KEY ("distribution_id") REFERENCES "public"."satsang_distribution_posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_destinations" ADD CONSTRAINT "satsang_distribution_destinations_distribution_id_satsang_distribution_posts_id_fk" FOREIGN KEY ("distribution_id") REFERENCES "public"."satsang_distribution_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_jobs" ADD CONSTRAINT "satsang_distribution_jobs_distribution_id_satsang_distribution_posts_id_fk" FOREIGN KEY ("distribution_id") REFERENCES "public"."satsang_distribution_posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_jobs" ADD CONSTRAINT "satsang_distribution_jobs_destination_id_satsang_distribution_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."satsang_distribution_destinations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_provider_events" ADD CONSTRAINT "satsang_distribution_provider_events_distribution_id_satsang_distribution_posts_id_fk" FOREIGN KEY ("distribution_id") REFERENCES "public"."satsang_distribution_posts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_provider_events" ADD CONSTRAINT "satsang_distribution_provider_events_destination_id_satsang_distribution_destinations_id_fk" FOREIGN KEY ("destination_id") REFERENCES "public"."satsang_distribution_destinations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "satsang_distribution_provider_events" ADD CONSTRAINT "satsang_distribution_provider_events_attempt_id_satsang_distribution_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."satsang_distribution_attempts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "communities_public_discovery_idx" ON "communities" USING btree ("approval_status","visibility","category");--> statement-breakpoint
CREATE INDEX "communities_owner_created_idx" ON "communities" USING btree ("owner_user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "community_blocks_pair_unique" ON "community_blocks" USING btree ("blocker_user_id","blocked_user_id");--> statement-breakpoint
CREATE INDEX "community_comments_post_created_idx" ON "community_comments" USING btree ("post_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "community_follows_community_user_unique" ON "community_follows" USING btree ("community_id","user_id");--> statement-breakpoint
CREATE INDEX "community_follows_user_created_idx" ON "community_follows" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "community_join_requests_community_user_unique" ON "community_join_requests" USING btree ("community_id","requester_user_id");--> statement-breakpoint
CREATE INDEX "community_join_requests_community_status_idx" ON "community_join_requests" USING btree ("community_id","status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "community_memberships_community_user_unique" ON "community_memberships" USING btree ("community_id","user_id");--> statement-breakpoint
CREATE INDEX "community_memberships_user_created_idx" ON "community_memberships" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "community_moderation_actions_community_created_idx" ON "community_moderation_actions" USING btree ("community_id","created_at");--> statement-breakpoint
CREATE INDEX "community_moderation_actions_target_created_idx" ON "community_moderation_actions" USING btree ("target_type","target_id","created_at");--> statement-breakpoint
CREATE INDEX "community_platform_admins_active_idx" ON "community_platform_admins" USING btree ("active");--> statement-breakpoint
CREATE INDEX "community_posts_community_created_idx" ON "community_posts" USING btree ("community_id","status","created_at");--> statement-breakpoint
CREATE INDEX "community_posts_author_created_idx" ON "community_posts" USING btree ("author_user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "community_profiles_user_unique" ON "community_profiles" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "community_reactions_post_user_unique" ON "community_reactions" USING btree ("post_id","user_id");--> statement-breakpoint
CREATE INDEX "community_reports_open_created_idx" ON "community_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "community_reports_scope_created_idx" ON "community_reports" USING btree ("community_id","status","created_at");--> statement-breakpoint
CREATE INDEX "satsang_distribution_approvals_post_created_idx" ON "satsang_distribution_approvals" USING btree ("distribution_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_attempts_job_number_unique" ON "satsang_distribution_attempts" USING btree ("job_id","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_attempts_idempotency_unique" ON "satsang_distribution_attempts" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "satsang_distribution_attempts_destination_created_idx" ON "satsang_distribution_attempts" USING btree ("destination_id","started_at");--> statement-breakpoint
CREATE INDEX "satsang_distribution_audit_post_created_idx" ON "satsang_distribution_audit_events" USING btree ("distribution_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_destinations_post_platform_unique" ON "satsang_distribution_destinations" USING btree ("distribution_id","platform");--> statement-breakpoint
CREATE INDEX "satsang_distribution_destinations_status_idx" ON "satsang_distribution_destinations" USING btree ("status","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_jobs_idempotency_unique" ON "satsang_distribution_jobs" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_jobs_open_destination_unique" ON "satsang_distribution_jobs" USING btree ("destination_id") WHERE "satsang_distribution_jobs"."status" in ('scheduled', 'queued', 'sending');--> statement-breakpoint
CREATE INDEX "satsang_distribution_jobs_due_idx" ON "satsang_distribution_jobs" USING btree ("status","scheduled_at");--> statement-breakpoint
CREATE INDEX "satsang_distribution_jobs_post_created_idx" ON "satsang_distribution_jobs" USING btree ("distribution_id","created_at");--> statement-breakpoint
CREATE INDEX "satsang_distribution_jobs_sending_lease_idx" ON "satsang_distribution_jobs" USING btree ("lease_expires_at") WHERE "satsang_distribution_jobs"."status" = 'sending';--> statement-breakpoint
CREATE INDEX "satsang_distribution_posts_status_created_idx" ON "satsang_distribution_posts" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "satsang_distribution_posts_schedule_idx" ON "satsang_distribution_posts" USING btree ("scheduled_at","status");--> statement-breakpoint
CREATE UNIQUE INDEX "satsang_distribution_provider_events_fingerprint_unique" ON "satsang_distribution_provider_events" USING btree ("event_fingerprint");--> statement-breakpoint
CREATE INDEX "satsang_distribution_provider_events_destination_received_idx" ON "satsang_distribution_provider_events" USING btree ("destination_id","received_at");