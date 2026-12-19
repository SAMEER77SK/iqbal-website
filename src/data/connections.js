// Sirf pakki jodiyan: Shikwa 1 aur 2 (video + Chishti), plus 9 word-match jodiyan.
// Database ki V4 migration mein bhi yahi 14 jodiyan hain.
export const connections = [
  { shikwa: 1,  direct: [1, 2, 5], sameTopic: [], uncertain: [] },
  { shikwa: 2,  direct: [3, 4],    sameTopic: [], uncertain: [] },
  { shikwa: 13, direct: [11],      sameTopic: [], uncertain: [] },
  { shikwa: 15, direct: [17, 29],  sameTopic: [], uncertain: [] },
  { shikwa: 16, direct: [12],      sameTopic: [], uncertain: [] },
  { shikwa: 17, direct: [20],      sameTopic: [], uncertain: [] },
  { shikwa: 21, direct: [16],      sameTopic: [], uncertain: [] },
  { shikwa: 22, direct: [8],       sameTopic: [], uncertain: [] },
  { shikwa: 24, direct: [24],      sameTopic: [], uncertain: [] },
  { shikwa: 31, direct: [28],      sameTopic: [], uncertain: [] },
]