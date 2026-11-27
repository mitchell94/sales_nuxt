import type { SubscriptionPaymentAttemptItem } from '~/types/subscription'

export const useSubscriptionPaymentReference = () => {
  const resolvePrimaryReference = (attempt?: SubscriptionPaymentAttemptItem | null) => {
    if (!attempt) return null

    return (
      attempt.culqiOrder?.paymentCode ||
      attempt.culqiOrder?.orderNumber ||
      attempt.orderNumber ||
      attempt.externalCode ||
      attempt.providerReference ||
      null
    )
  }

  return {
    resolvePrimaryReference,
  }
}
