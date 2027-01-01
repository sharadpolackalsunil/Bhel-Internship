// Shared scale of the SGPA dot strips and their axis
export const STRIP_WIDTH = 560
export const stripX = (sgpa) => 8 + (sgpa / 10) * (STRIP_WIDTH - 16)
