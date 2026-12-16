-- 建表脚本：与 125.md 表结构完全一致
-- 执行前请先创建数据库，然后在本库中执行本文件

-- ========== 1. 创建序列 ==========
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_affiliates_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_apikeys_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_credits_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_feedbacks_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_image_generations_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_orders_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_posts_id_seq;
CREATE SEQUENCE IF NOT EXISTS public.geminimusic_users_id_seq;

-- ========== 2. 创建表 ==========

CREATE TABLE public.geminimusic_affiliates (
  id integer NOT NULL DEFAULT nextval('geminimusic_affiliates_id_seq'::regclass),
  user_uuid character varying NOT NULL,
  created_at timestamp with time zone,
  status character varying NOT NULL DEFAULT ''::character varying,
  invited_by character varying NOT NULL,
  paid_order_no character varying NOT NULL DEFAULT ''::character varying,
  paid_amount integer NOT NULL DEFAULT 0,
  reward_percent integer NOT NULL DEFAULT 0,
  reward_amount integer NOT NULL DEFAULT 0,
  CONSTRAINT geminimusic_affiliates_pkey PRIMARY KEY (id)
);

CREATE TABLE public.geminimusic_apikeys (
  id integer NOT NULL DEFAULT nextval('geminimusic_apikeys_id_seq'::regclass),
  api_key character varying NOT NULL,
  title character varying,
  user_uuid character varying NOT NULL,
  created_at timestamp with time zone,
  status character varying,
  CONSTRAINT geminimusic_apikeys_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_apikeys_api_key_key UNIQUE (api_key)
);

CREATE TABLE public.geminimusic_credits (
  id integer NOT NULL DEFAULT nextval('geminimusic_credits_id_seq'::regclass),
  trans_no character varying NOT NULL,
  created_at timestamp with time zone,
  user_uuid character varying NOT NULL,
  trans_type character varying NOT NULL,
  credits integer NOT NULL,
  order_no character varying,
  expired_at timestamp with time zone,
  CONSTRAINT geminimusic_credits_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_credits_trans_no_key UNIQUE (trans_no)
);

CREATE TABLE public.geminimusic_feedbacks (
  id integer NOT NULL DEFAULT nextval('geminimusic_feedbacks_id_seq'::regclass),
  created_at timestamp with time zone,
  status character varying,
  user_uuid character varying,
  content text,
  rating integer,
  CONSTRAINT geminimusic_feedbacks_pkey PRIMARY KEY (id)
);

CREATE TABLE public.geminimusic_image_generations (
  id integer NOT NULL DEFAULT nextval('geminimusic_image_generations_id_seq'::regclass),
  uuid character varying NOT NULL,
  user_uuid character varying NOT NULL,
  original_image_url character varying,
  generated_image_url character varying,
  theme character varying NOT NULL,
  elements text,
  status character varying NOT NULL,
  credits_used integer NOT NULL,
  replicate_prediction_id character varying,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  kie_task_id character varying,
  kie_original_url text,
  r2_url text,
  provider character varying,
  model character varying,
  error_message text,
  cost_time integer,
  CONSTRAINT geminimusic_image_generations_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_image_generations_uuid_key UNIQUE (uuid)
);

CREATE TABLE public.geminimusic_orders (
  id integer NOT NULL DEFAULT nextval('geminimusic_orders_id_seq'::regclass),
  order_no character varying NOT NULL,
  created_at timestamp with time zone,
  user_uuid character varying NOT NULL DEFAULT ''::character varying,
  user_email character varying NOT NULL DEFAULT ''::character varying,
  amount integer NOT NULL,
  interval character varying,
  expired_at timestamp with time zone,
  status character varying NOT NULL,
  stripe_session_id character varying,
  credits integer NOT NULL,
  currency character varying,
  sub_id character varying,
  sub_interval_count integer,
  sub_cycle_anchor integer,
  sub_period_end integer,
  sub_period_start integer,
  sub_times integer,
  product_id character varying,
  product_name character varying,
  valid_months integer,
  order_detail text,
  paid_at timestamp with time zone,
  paid_email character varying,
  paid_detail text,
  CONSTRAINT geminimusic_orders_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_orders_order_no_key UNIQUE (order_no)
);

CREATE TABLE public.geminimusic_posts (
  id integer NOT NULL DEFAULT nextval('geminimusic_posts_id_seq'::regclass),
  uuid character varying NOT NULL,
  slug character varying,
  title character varying,
  description text,
  content text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  status character varying,
  cover_url character varying,
  author_name character varying,
  author_avatar_url character varying,
  locale character varying,
  CONSTRAINT geminimusic_posts_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_posts_uuid_key UNIQUE (uuid)
);

CREATE TABLE public.geminimusic_users (
  id integer NOT NULL DEFAULT nextval('geminimusic_users_id_seq'::regclass),
  uuid character varying NOT NULL,
  email character varying NOT NULL,
  created_at timestamp with time zone,
  nickname character varying,
  avatar_url character varying,
  locale character varying,
  signin_type character varying,
  signin_ip character varying,
  signin_provider character varying,
  signin_openid character varying,
  invite_code character varying NOT NULL DEFAULT ''::character varying,
  updated_at timestamp with time zone,
  invited_by character varying NOT NULL DEFAULT ''::character varying,
  is_affiliate boolean NOT NULL DEFAULT false,
  utm_source character varying,
  country_code character varying,
  country_name character varying,
  CONSTRAINT geminimusic_users_pkey PRIMARY KEY (id),
  CONSTRAINT geminimusic_users_uuid_key UNIQUE (uuid)
);
