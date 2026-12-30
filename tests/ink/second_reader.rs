// A second reader of Ink 1, written from site/ink/README.md to prove that the page is enough.
//   second_reader <primer file> <text form>     writes the rows to standard output
// It takes the frame apart and decodes the rows. It leaves the check bytes and the seal to the caller.
use std::io::Write;

const LETTERS: &[u8] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:";
const L: [i32; 25] = [
    32768, 40793, 47911, 53581, 57724, 60568, 62428, 63607, 64357, 64820, 65097, 65270, 65374, 65437, 65476, 65500,
    65514, 65523, 65528, 65531, 65533, 65534, 65535, 65535, 65535,
];
const CONTEXTS: usize = 9;
const INPUTS: usize = 11;
const TABLE: u32 = 1 << 18;

fn squash(d: i32) -> i32 {
    if d < 0 {
        return 65536 - squash((-d).min(2047));
    }
    let (i, part) = ((d >> 7) as usize, d & 127);
    (L[i] * (128 - part) + L[i + 1] * part) >> 7
}

fn stir(a: i32, b: i32) -> i32 {
    let h = (a ^ b.wrapping_mul(0x2545F491)).wrapping_mul(0x5BD1E995);
    h ^ ((h as u32) >> 15) as i32
}

fn clamp(d: i32) -> i32 {
    d.clamp(-2047, 2047)
}

/// (zeros, ones, last bit) of every history, in order.
fn histories() -> Vec<(i32, i32, i32)> {
    let mut all = vec![];
    for seen in 0..=40 {
        for ones in 0..=seen {
            for last in 0..2 {
                let zeros = seen - ones;
                let only = if zeros == 0 && ones > 0 { 1 } else { 0 };
                if exists(zeros, ones) && (zeros > 0 && ones > 0 || last == only) {
                    all.push((zeros, ones, last));
                }
            }
        }
    }
    all
}

fn exists(a: i32, b: i32) -> bool {
    let (few, many) = (a.min(b), a.max(b));
    few <= 3 && many <= [40, 30, 12, 5][few as usize]
}

fn after((zeros, ones, _): (i32, i32, i32), bit: i32) -> (i32, i32, i32) {
    let (mut same, mut other) = if bit == 1 { (ones + 1, zeros) } else { (zeros + 1, ones) };
    if other > 2 {
        other = 32 - other.leading_zeros() as i32;
    }
    while !exists(same, other) {
        same -= 1;
    }
    if bit == 1 { (other, same, 1) } else { (same, other, 0) }
}

#[allow(non_snake_case)]
struct Model {
    stretch: Vec<i32>,
    next: Vec<[u8; 2]>,
    table: Vec<u8>,
    context: [i32; CONTEXTS],
    row: [usize; CONTEXTS],
    guess: Vec<i32>,
    moved: Vec<i32>,
    plain: [i32; 256],
    trust: [i32; 64],
    weight: Vec<[i32; INPUTS]>,
    top: Vec<[i32; 3]>,
    fix: Vec<[i32; 33]>,
    input: [i32; INPUTS],
    set: [usize; 3],
    out: [i32; 3],
    mixed: i32,
    fix_at: (usize, usize),
    p: i32,
    B: i32,
    N: usize,
    last4: i32,
    word: i32,
    before: i32,
    shape: i32,
    string: i32,
    key: i32,
    inside: bool,
    escaped: bool,
    line: i32,
    number: i32,
    digits: i32,
    text: Vec<u8>,
    seen: Vec<usize>,
    from: usize,
    length: usize,
}

impl Model {
    fn new() -> Self {
        let all = histories();
        let place = |h| all.iter().position(|x| *x == h).unwrap() as u8;
        let first: Vec<i32> = (0..256)
            .map(|i| all.get(i).map_or(0, |&(z, o, _)| ((2 * o + 1) as i64 * 65535 / (2 * (z + o + 1)) as i64) as i32))
            .collect();
        let mut fix = [0; 33];
        for (i, f) in fix.iter_mut().enumerate() {
            *f = squash((128 * i as i32 - 2048).min(2047));
        }
        let mut model = Model {
            stretch: (0..4096).map(|q| (-2047..2047).find(|&d| squash(d) >= 16 * q + 8).unwrap_or(2047)).collect(),
            next: all.iter().map(|&h| [place(after(h, 0)), place(after(h, 1))]).collect(),
            table: vec![0; TABLE as usize * 16],
            context: [0; CONTEXTS],
            row: [0; CONTEXTS],
            guess: (0..CONTEXTS).flat_map(|_| first.clone()).collect(),
            moved: vec![0; CONTEXTS * 256],
            plain: [32768; 256],
            trust: [56000; 64],
            weight: vec![[12000; INPUTS]; 640],
            top: vec![[21845; 3]; 256],
            fix: vec![fix; 1024],
            input: [0; INPUTS],
            set: [0; 3],
            out: [0; 3],
            mixed: 0,
            fix_at: (0, 0),
            p: 0,
            B: 1,
            N: 1,
            last4: 0,
            word: 0,
            before: 0,
            shape: 0,
            string: 0,
            key: 0,
            inside: false,
            escaped: false,
            line: 0,
            number: 0,
            digits: -1,
            text: vec![],
            seen: vec![0; 65536],
            from: 0,
            length: 0,
        };
        model.set_contexts();
        model.find_rows();
        model.predict();
        model
    }

    fn expected(&self) -> i32 {
        ((self.text[self.from] as i32 | 256) >> (7 - (31 - self.B.leading_zeros() as i32))) & 1
    }

    fn predict(&mut self) {
        let byte = self.B as usize;
        let mut known = 0;
        for i in 0..CONTEXTS {
            let history = self.table[self.row[i] + self.N] as usize;
            self.input[i] = 0;
            if history > 0 {
                known += 1;
                self.input[i] = self.stretch[(self.guess[i * 256 + history] >> 4) as usize];
            }
        }
        self.input[9] = 0;
        if self.length > 0 {
            let trust = self.stretch[(self.trust[self.length.min(63)] >> 4) as usize];
            self.input[9] = if self.expected() == 1 { trust } else { -trust };
        }
        self.input[10] = self.stretch[(self.plain[byte] >> 4) as usize];
        let c1 = self.last4 & 255;
        let r = match self.length { 0 => 0, 1..=15 => 1, 16..=31 => 2, _ => 3 };
        self.set = [byte, 256 + c1 as usize, 512 + 16 * r + known + if self.word != 0 { 64 } else { 0 }];
        let mut mixed = 0i32;
        for s in 0..3 {
            let weight = &self.weight[self.set[s]];
            let sum = (0..INPUTS).fold(0i32, |sum, i| sum.wrapping_add(self.input[i].wrapping_mul(weight[i]) >> 8));
            self.out[s] = clamp(sum >> 8);
            mixed = mixed.wrapping_add(self.out[s].wrapping_mul(self.top[byte][s]) >> 8);
        }
        self.mixed = clamp(mixed >> 8);
        let list = ((stir(c1, 77) ^ self.B) & 1023) as usize;
        let (i, w) = (((self.mixed + 2048) >> 7) as usize, (self.mixed + 2048) & 127);
        let fixed = (self.fix[list][i] * (128 - w) + self.fix[list][i + 1] * w) >> 7;
        self.fix_at = (list, if w >= 64 { i + 1 } else { i });
        self.p = ((squash(self.mixed) + fixed) >> 1).clamp(4, 65532);
    }

    fn learn(&mut self, bit: i32) {
        let byte = self.B as usize;
        let target = 65535 * bit;
        for s in 0..3 {
            let step = self.out[s].wrapping_mul((65536 * bit - squash(self.mixed)) >> 3).wrapping_add(8192) >> 14;
            self.top[byte][s] = self.top[byte][s].wrapping_add(step);
            let e = ((65536 * bit - squash(self.out[s])) * 5) >> 3;
            if e <= -512 || e >= 512 {
                for i in 0..INPUTS {
                    let step = self.input[i].wrapping_mul(e).wrapping_add(8192) >> 14;
                    let weight = &mut self.weight[self.set[s]][i];
                    *weight = weight.wrapping_add(step);
                }
            }
        }
        for i in 0..CONTEXTS {
            let at = self.row[i] + self.N;
            let history = self.table[at] as usize;
            if history > 0 {
                let g = i * 256 + history;
                self.guess[g] += (((target - self.guess[g]) >> 1) * (131072 / (2 * self.moved[g] + 3))) >> 15;
                self.moved[g] = (self.moved[g] + 1).min(255);
            }
            self.table[at] = self.next[history][bit as usize];
        }
        self.plain[byte] += (target - self.plain[byte]) >> 5;
        let fix = &mut self.fix[self.fix_at.0][self.fix_at.1];
        *fix += (target - *fix) >> 6;
        if self.length > 0 {
            let right = self.expected() == bit;
            let trust = &mut self.trust[self.length.min(63)];
            *trust += (if right { 65535 } else { 0 } - *trust) >> 6;
            if !right {
                self.length = 0;
            }
        }
        self.B = self.B * 2 + bit;
        self.N = self.N * 2 + bit as usize;
        if self.B > 255 {
            self.take((self.B & 255) as u8);
            self.B = 1;
            self.set_contexts();
        }
        if self.N > 15 {
            self.N = 1;
            self.find_rows();
        }
        self.predict();
    }

    fn take(&mut self, byte: u8) {
        let c = byte as i32;
        self.last4 = (self.last4 << 8) | c;
        self.text.push(byte);
        let letter = byte.is_ascii_alphabetic() || c >= 128;
        let digit = byte.is_ascii_digit();
        if (letter || digit) && !self.escaped {
            self.word = self.word.wrapping_add((c | 32) + 1).wrapping_mul(0x2F0B4C47);
        } else if self.word != 0 {
            self.before = self.word;
            self.word = 0;
        }
        let kind = match byte {
            _ if letter => if c < 97 { 1 } else { 2 },
            _ if digit => 3,
            b' ' => 4,
            b'"' => 5,
            b'.' => 6,
            b',' => 7,
            b'\\' => 8,
            _ => 9,
        };
        self.shape = (self.shape << 4) | kind;

        if self.escaped && byte == b'n' {
            self.digits = 0;
            self.number = 0;
        } else if self.digits >= 0 {
            if digit && self.digits < 4 {
                self.number = self.number * 10 + c - 48;
                self.digits += 1;
            } else {
                if byte == b'.' && self.digits > 0 {
                    self.line = self.number;
                }
                self.digits = -1;
            }
        }

        if self.escaped {
            self.escaped = false;
        } else if byte == b'\\' {
            self.escaped = true;
        } else if byte == b'"' {
            self.inside = !self.inside;
            if self.inside {
                (self.string, self.line, self.number, self.digits) = (0, 0, 0, 0);
            }
        } else if self.inside {
            self.string = self.string.wrapping_add(c + 1).wrapping_mul(0x01000193);
        } else if byte == b':' {
            self.key = self.string;
        }

        if self.length > 0 {
            self.from += 1;
            self.length += 1;
        }
        let slot = (stir(self.last4, 0) as u32 >> 16) as usize;
        let at = self.text.len();
        if self.length == 0 {
            let f = self.seen[slot];
            let same = (0..f.min(32)).take_while(|k| self.text[f - 1 - k] == self.text[at - 1 - k]).count();
            if same >= 5 {
                self.from = f;
                self.length = same;
            }
        }
        self.seen[slot] = at;
    }

    fn set_contexts(&mut self) {
        let c1 = self.last4 & 0xFF;
        let count = (self.line + 1).to_string();
        self.context = [
            stir(c1, 1),
            stir(self.last4 & 0xFFFF, 2),
            stir(self.last4 & 0xFFFFFF, 3),
            stir(self.shape & 0xFFFFF, 4),
            stir(self.key ^ c1.wrapping_mul(0x01000193), 5),
            stir(self.string ^ self.key.wrapping_mul(0x3D4D51CB), 6),
            stir(self.word ^ c1, 7),
            stir(self.word ^ self.before.wrapping_mul(0x2F0B4C47), 8),
            if self.digits >= 0 {
                stir(*count.as_bytes().get(self.digits as usize).unwrap_or(&b'.') as i32, 9)
            } else {
                stir(self.shape ^ c1.wrapping_mul(0x01000193), 10)
            },
        ];
    }

    fn find_rows(&mut self) {
        for i in 0..CONTEXTS {
            let h = stir(self.context[i], self.B + 1) as u32;
            let check = (h >> 24) as u8;
            let one = (h & (TABLE - 1)) as usize * 16;
            let two = one ^ 16;
            self.row[i] = if self.table[one] == check {
                one
            } else if self.table[two] == check {
                two
            } else {
                let row = if self.table[one + 1] <= self.table[two + 1] { one } else { two };
                self.table[row..row + 16].fill(0);
                self.table[row] = check;
                row
            };
        }
    }
}

fn from_text(text: &str) -> Option<Vec<u8>> {
    let values: Option<Vec<usize>> = text.strip_suffix('0')?.bytes().map(|c| LETTERS.iter().position(|l| *l == c)).collect();
    let mut bytes = vec![];
    for part in values?.chunks(3) {
        let value = part.iter().rev().fold(0, |sum, v| sum * 43 + v);
        match part.len() {
            3 if value < 65536 => bytes.extend([(value >> 8) as u8, value as u8]),
            2 if value < 256 => bytes.push(value as u8),
            _ => return None,
        }
    }
    Some(bytes)
}

fn decode(primer: &[u8], stream: &[u8], length: usize) -> Option<Vec<u8>> {
    let mut model = Model::new();
    for c in primer {
        for i in (0..8).rev() {
            model.learn(((c >> i) & 1) as i32);
        }
    }
    let mut taken = 0;
    let mut next = || {
        taken += 1;
        stream.get(taken - 1).copied().unwrap_or(0) as u32
    };
    let (mut low, mut high, mut value) = (0u32, u32::MAX, 0u32);
    for _ in 0..4 {
        value = value << 8 | next();
    }
    let mut rows = vec![];
    while rows.len() < length {
        let mut c = 0u32;
        for _ in 0..8 {
            let (range, p) = (high - low, model.p as u32);
            let middle = low + (range >> 16) * p + (((range & 65535) * p) >> 16);
            let bit = value <= middle;
            if bit { high = middle } else { low = middle + 1 }
            while low >> 24 == high >> 24 {
                low <<= 8;
                high = high << 8 | 255;
                value = value << 8 | next();
            }
            model.learn(bit as i32);
            c = c * 2 + bit as u32;
        }
        if c < 32 && c != 10 || c > 244 {
            return None;
        }
        rows.push(c as u8);
    }
    Some(rows)
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let primer = std::fs::read(&args[1]).expect("the primer file");
    let frame = from_text(&args[2]).expect("not ink");
    let (mut length, mut at) = (0usize, 1);
    loop {
        length |= ((frame[at] & 127) as usize) << (7 * (at - 1));
        at += 1;
        if frame[at - 1] < 128 {
            break;
        }
    }
    at += if frame[0] == 0x11 { 96 } else { 2 };
    let rows = decode(&primer, &frame[at..], length).expect("damaged");
    std::io::stdout().write_all(&rows).unwrap();
}
