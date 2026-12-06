/** Petite pause utilisée par les appels encore simulés (backend pas prêt). */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
