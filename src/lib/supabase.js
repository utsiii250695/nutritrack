import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ygxaazooptousbaaiwqp.supabase.co'
const SUPABASE_KEY = 'sb_publishable_FMrK3iaTEuWA_8ozR24KRQ_5SgaywiU'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
