-- C40CS-79: AI feedback rate limiting

CREATE TABLE IF NOT EXISTS public.resume_feedback_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Optimize per-user rate limit lookups
CREATE INDEX IF NOT EXISTS idx_resume_feedback_requests_user_time
ON public.resume_feedback_requests (user_id, requested_at);

-- Enable Row Level Security
ALTER TABLE public.resume_feedback_requests
ENABLE ROW LEVEL SECURITY;

-- Prevent direct access to rate limit records
REVOKE ALL PRIVILEGES
ON TABLE public.resume_feedback_requests
FROM PUBLIC, anon, authenticated;

-- Atomically check and reserve an AI feedback request
CREATE OR REPLACE FUNCTION public.reserve_resume_feedback_request()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_now TIMESTAMPTZ;
    v_request_count INTEGER;
    v_max_requests CONSTANT INTEGER := 5;
    v_window CONSTANT INTERVAL := INTERVAL '60 seconds';
BEGIN
    -- Require an authenticated user
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    -- Acquire a transaction-level lock for this user
    PERFORM pg_advisory_xact_lock(
        hashtextextended(
            'resume_feedback:' || v_user_id::TEXT, 0
        )
    );

    -- Capture the current time after acquiring the lock
    v_now := clock_timestamp();

    -- Remove expired requests
    DELETE FROM public.resume_feedback_requests
    WHERE user_id = v_user_id
    AND requested_at <= v_now - v_window;

    -- Count remaining requests
    SELECT COUNT(*)
    INTO v_request_count
    FROM public.resume_feedback_requests
    WHERE user_id = v_user_id;

    -- Reject if the user has reached the limit
    IF v_request_count >= v_max_requests THEN
        RETURN FALSE;
    END IF;

    -- Reserve a request slot
    INSERT INTO public.resume_feedback_requests (
        user_id,
        requested_at
    )
    VALUES (
        v_user_id,
        v_now
    );

    RETURN TRUE;
END;
$$;

-- Restrict execution to authenticated users
REVOKE ALL PRIVILEGES
ON FUNCTION public.reserve_resume_feedback_request()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE
ON FUNCTION public.reserve_resume_feedback_request()
TO authenticated;