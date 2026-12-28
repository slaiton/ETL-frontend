import {
  processCertificatesCancellation,
  searchCertificatesForCancellation,
  type CancellationSearchBy,
} from "../../../api/cancellation";

export const useCertificateCancellation = () => {
  const search = async (references: string[], searchBy: CancellationSearchBy) => {
    return await searchCertificatesForCancellation(references, searchBy);
  };

  const process = async (references: string[], searchBy: CancellationSearchBy) => {
    return await processCertificatesCancellation(references, searchBy);
  };

  return {
    search,
    process,
  };
};