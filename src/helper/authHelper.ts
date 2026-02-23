export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_input: 'Invalid input.',
  telegram_auth_expired: 'Your Telegram login expired – please try again.',
  at_least_one_auth_method_required:
    'Internal error: no authentication method supplied.',
  accounts_already_linked: 'Accounts already linked',
  telegram_id_already_linked:
    'This Telegram account is already linked to another user.',
  referral_code_not_found: 'Invalid referral code. Please check and try again.',
  privy_id_required: 'Internal error: privy_id missing.',
  internal_server_error: 'Something went wrong on our side. Please try again.',
  user_not_found: 'User not found.',
  wallet_already_linked: 'This account is already linked to another wallet',
  privy_authentication_required: 'Please log in with Privy to continue.',
  referral_code_already_in_use:
    'Referral code already in use. Please try a different one.',
  claim_address_required: 'claimAddress is required.',
  claim_amount_required: 'claimAmount is required and must be a string.',
  authentication_required: 'Authentication required – Please log in again.',
  invalid_claim_amount_format: 'Invalid claimAmount format.',
  no_authentication_provided: 'Authentication required – Please log in again.',
};