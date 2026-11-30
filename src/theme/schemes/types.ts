/** One colour scheme: M3 roles as hex. theme.ts turns a scheme into the MUI palette. */
export type Scheme = {
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  secondary: string
  onSecondary: string
  secondaryContainer: string
  onSecondaryContainer: string
  tertiary: string
  onTertiary: string
  tertiaryContainer: string
  onTertiaryContainer: string
  error: string
  errorContainer: string
  onErrorContainer: string
  success: string
  warning: string
  surface: string
  surfaceDim: string
  surfaceBright: string
  surfaceContainerLowest: string
  surfaceContainerLow: string
  surfaceContainer: string
  surfaceContainerHigh: string
  surfaceContainerHighest: string
  onSurface: string
  onSurfaceVariant: string
  outline: string
  outlineVariant: string
  /** Table colours. Any left out are derived from the roles above (theme.ts `tableRoles`). */
  table?: Partial<TableTokens>
}

/** Colours every table on the site reads (tableStyles.ts), so a scheme can give tables their own tint. */
export type TableTokens = {
  /** Header band and its text. */
  headerBg: string
  headerText: string
  /** The firm rule under the header. */
  headerRule: string
  /** Odd rows (and the wrapper). */
  rowBg: string
  /** Even rows. */
  stripeBg: string
  /** Row under the pointer. */
  hoverBg: string
  /** Lines between rows and round the table. */
  border: string
}
