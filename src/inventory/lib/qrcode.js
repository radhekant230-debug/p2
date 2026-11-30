/**
 * Pure JavaScript QR Code (Model 2, Byte Mode, Error Correction Level M) Encoder
 * Supports Versions 1 to 6 (up to 106 UTF-8 bytes) with zero external dependencies.
 */

// GF(256) exp & log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(() => {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsComputeEC(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount)
  const buf = new Uint8Array(data.length + ecCount)
  buf.set(data)
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i]
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        buf[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return Array.from(buf.slice(data.length))
}

// Version specs for Error Correction Level M (1..6)
// [version, size, totalDataCodewords, ecPerBlock, blocksGroup1, dataPerBlock1, blocksGroup2, dataPerBlock2, alignmentPositions]
const VERSION_SPECS_M = [
  null,
  [1, 21, 16, 10, 1, 16, 0, 0, []],
  [2, 25, 28, 16, 1, 28, 0, 0, [6, 18]],
  [3, 29, 44, 26, 1, 44, 0, 0, [6, 22]],
  [4, 33, 64, 18, 2, 32, 0, 0, [6, 26]],
  [5, 37, 86, 24, 2, 43, 0, 0, [6, 30]],
  [6, 41, 108, 16, 4, 27, 0, 0, [6, 34]],
]

function selectVersion(byteLen) {
  for (let v = 1; v <= 6; v++) {
    const capacityBytes = VERSION_SPECS_M[v][2] - 2 // 4-bit mode + 8-bit count = 12 bits -> 2 bytes overhead
    if (byteLen <= capacityBytes) return VERSION_SPECS_M[v]
  }
  return VERSION_SPECS_M[6]
}

function encodeDataCodewords(bytes, spec) {
  const totalData = spec[2]
  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1)
    }
  }

  // Mode 0100 (Byte mode)
  pushBits(0b0100, 4)
  // Character count (8 bits for versions 1..9)
  const maxBytes = totalData - 2
  const payload = bytes.slice(0, maxBytes)
  pushBits(payload.length, 8)

  for (const b of payload) {
    pushBits(b, 8)
  }

  // Terminator (up to 4 zeros)
  const maxBits = totalData * 8
  const termLen = Math.min(4, maxBits - bits.length)
  for (let i = 0; i < termLen; i++) bits.push(0)

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0)

  const codewords = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j]
    codewords.push(byte)
  }

  // Pad codewords 0xEC, 0x11
  let padIdx = 0
  while (codewords.length < totalData) {
    codewords.push(padIdx % 2 === 0 ? 0xec : 0x11)
    padIdx++
  }

  return codewords
}

function buildFinalBitStream(codewords, spec) {
  const [, , , ecPerBlock, b1, d1] = spec
  const dataBlocks = []
  const ecBlocks = []
  let offset = 0

  for (let b = 0; b < b1; b++) {
    const slice = codewords.slice(offset, offset + d1)
    offset += d1
    dataBlocks.push(slice)
    ecBlocks.push(rsComputeEC(slice, ecPerBlock))
  }

  const interleaved = []
  for (let i = 0; i < d1; i++) {
    for (let b = 0; b < b1; b++) interleaved.push(dataBlocks[b][i])
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < b1; b++) interleaved.push(ecBlocks[b][i])
  }

  const bits = []
  for (const byte of interleaved) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1)
  }
  return bits
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1))
}

function placeFinderPattern(matrix, reserved, row, col) {
  const size = matrix.length
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r
      const cc = col + c
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
      reserved[rr][cc] = 1
      if (r === -1 || r === 7 || c === -1 || c === 7) {
        matrix[rr][cc] = 0
      } else if (
        r === 0 || r === 6 || c === 0 || c === 6 ||
        (r >= 2 && r <= 4 && c >= 2 && c <= 4)
      ) {
        matrix[rr][cc] = 1
      } else {
        matrix[rr][cc] = 0
      }
    }
  }
}

function placeAlignmentPattern(matrix, reserved, centerR, centerC) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = centerR + r
      const cc = centerC + c
      if (reserved[rr][cc]) return
    }
  }
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = centerR + r
      const cc = centerC + c
      reserved[rr][cc] = 1
      const dist = Math.max(Math.abs(r), Math.abs(c))
      matrix[rr][cc] = dist === 2 || dist === 0 ? 1 : 0
    }
  }
}

function computeFormatBits(ecLevelBits, maskPattern) {
  const data = (ecLevelBits << 3) | maskPattern
  let rem = data << 10
  const poly = 0b10100110111
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10)
  }
  const combined = ((data << 10) | rem) ^ 0b101010000010010
  return combined
}

function applyFormatInfo(matrix, reserved, maskPattern) {
  const size = matrix.length
  // Level M = 00
  const fmt = computeFormatBits(0b00, maskPattern)
  const getBit = (idx) => (fmt >> idx) & 1

  // Top-left horizontal & vertical
  for (let i = 0; i <= 5; i++) {
    matrix[8][i] = getBit(14 - i)
    reserved[8][i] = 1
  }
  matrix[8][7] = getBit(8)
  reserved[8][7] = 1
  matrix[8][8] = getBit(7)
  reserved[8][8] = 1
  matrix[7][8] = getBit(6)
  reserved[7][8] = 1
  for (let i = 0; i <= 5; i++) {
    matrix[5 - i][8] = getBit(5 - i)
    reserved[5 - i][8] = 1
  }

  // Bottom-left vertical & top-right horizontal
  for (let i = 0; i <= 6; i++) {
    matrix[size - 1 - i][8] = getBit(14 - i)
    reserved[size - 1 - i][8] = 1
  }
  matrix[size - 8][8] = 1 // Dark module
  reserved[size - 8][8] = 1

  for (let i = 0; i <= 7; i++) {
    matrix[8][size - 8 + i] = getBit(7 - i)
    reserved[8][size - 8 + i] = 1
  }
}

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]

function penaltyScore(matrix) {
  const n = matrix.length
  let score = 0
  // Rule 1: 5+ consecutive same-color modules
  for (let r = 0; r < n; r++) {
    let run = 1
    for (let c = 1; c < n; c++) {
      if (matrix[r][c] === matrix[r][c - 1]) {
        run++
        if (run === 5) score += 3
        else if (run > 5) score += 1
      } else run = 1
    }
  }
  for (let c = 0; c < n; c++) {
    let run = 1
    for (let r = 1; r < n; r++) {
      if (matrix[r][c] === matrix[r - 1][c]) {
        run++
        if (run === 5) score += 3
        else if (run > 5) score += 1
      } else run = 1
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = matrix[r][c]
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        score += 3
      }
    }
  }
  return score
}

/**
 * Generates a QR Code matrix for the given string.
 * Returns { size: number, modules: boolean[][] }
 */
export function encodeQRCode(text) {
  const str = String(text || '').trim()
  if (!str) return { size: 0, modules: [] }

  const encoder = new TextEncoder()
  const bytes = Array.from(encoder.encode(str))
  const spec = selectVersion(bytes.length)
  const size = spec[1]
  const alignPositions = spec[8]

  const codewords = encodeDataCodewords(bytes, spec)
  const dataBits = buildFinalBitStream(codewords, spec)

  const baseMatrix = createMatrix(size)
  const reserved = createMatrix(size).map((row) => row.fill(0))

  // Finder patterns
  placeFinderPattern(baseMatrix, reserved, 0, 0)
  placeFinderPattern(baseMatrix, reserved, 0, size - 7)
  placeFinderPattern(baseMatrix, reserved, size - 7, 0)

  // Alignment patterns
  for (const r of alignPositions) {
    for (const c of alignPositions) {
      placeAlignmentPattern(baseMatrix, reserved, r, c)
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0 ? 1 : 0
    if (!reserved[6][i]) {
      baseMatrix[6][i] = val
      reserved[6][i] = 1
    }
    if (!reserved[i][6]) {
      baseMatrix[i][6] = val
      reserved[i][6] = 1
    }
  }

  // Reserve format info cells before data placement
  applyFormatInfo(baseMatrix, reserved, 0)

  // Place data bits in zig-zag columns
  let bitIdx = 0
  let upward = true
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col-- // Skip vertical timing column
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc
        if (!reserved[row][c]) {
          baseMatrix[row][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0
        }
      }
    }
    upward = !upward
  }

  // Choose best mask 0..7
  let bestMask = 0
  let bestScore = Infinity
  let bestMatrix = null

  for (let m = 0; m < 8; m++) {
    const candidate = baseMatrix.map((row) => Int8Array.from(row))
    const maskFn = MASK_FNS[m]
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskFn(r, c)) {
          candidate[r][c] ^= 1
        }
      }
    }
    applyFormatInfo(candidate, reserved.map((r) => Int8Array.from(r)), m)
    const sc = penaltyScore(candidate)
    if (sc < bestScore) {
      bestScore = sc
      bestMask = m
      bestMatrix = candidate
    }
  }

  // Suppress unused warning
  void bestMask

  return {
    size,
    modules: bestMatrix.map((row) => Array.from(row, (v) => v === 1)),
  }
}
