/** Message to show for whatever was thrown. */
export const errorMessage = (error: unknown, fallback = 'Une erreur est survenue.'): string =>
  error instanceof Error && error.message ? error.message : fallback;
