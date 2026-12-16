import { getIsoTimestr, getOneYearLaterTimestr } from "@/lib/time";
import { insertCreditOnce } from "@/models/credit";
import { CreditsTransType } from "@/services/credit";

export async function refundVocalRemoverCreditsOnce(input: {
  generationId: string;
  userUuid: string;
  credits: number;
}) {
  return insertCreditOnce({
    trans_no: `vocal_remover_refund:${input.generationId}`,
    created_at: getIsoTimestr(),
    user_uuid: input.userUuid,
    trans_type: CreditsTransType.Refund,
    credits: input.credits,
    order_no: "",
    expired_at: getOneYearLaterTimestr(),
  });
}
