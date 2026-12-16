import { Router } from 'express';

const router = Router();
const LEETCODE_GRAPHQL = 'https://leetcode.com/graphql';

const USER_PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
        reputation
        aboutMe
      }
      submitStats {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
      }
      languageProblemCount {
        languageName
        problemsSolved
      }
      tagProblemCounts {
        advanced { tagName problemsSolved }
        intermediate { tagName problemsSolved }
        fundamental { tagName problemsSolved }
      }
      badges {
        id
        displayName
        icon
      }
      userCalendar {
        streak
        totalActiveDays
        submissionCalendar
      }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
      topPercentage
    }
    recentAcSubmissionList(username: $username, limit: 10) {
      id
      title
      titleSlug
      timestamp
      lang
    }
  }
`;

const VERIFY_QUERY = `
  query verifyUser($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
      }
      submitStats {
        acSubmissionNum {
          difficulty
          count
        }
      }
    }
  }
`;

async function queryLeetCode(query, variables) {
  const res = await fetch(LEETCODE_GRAPHQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'Mozilla/5.0 (compatible; RozgaarHub/1.0)',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`LeetCode API returned ${res.status}`);
  }
  return res.json();
}

router.get('/verify/:username', async (req, res) => {
  const username = req.params.username?.trim();
  if (!username) {
    return res.status(400).json({ valid: false, error: 'Username is required' });
  }
  try {
    const json = await queryLeetCode(VERIFY_QUERY, { username });
    const user = json?.data?.matchedUser;
    if (!user) {
      return res.status(404).json({ valid: false, error: 'LeetCode user not found' });
    }
    const allStat = user.submitStats?.acSubmissionNum?.find((s) => s.difficulty === 'All');
    return res.json({
      valid: true,
      username: user.username,
      realName: user.profile?.realName || user.username,
      avatar: user.profile?.userAvatar || null,
      totalSolved: allStat?.count ?? 0,
    });
  } catch (err) {
    return res.status(503).json({
      valid: false,
      unavailable: true,
      error: 'Unable to reach LeetCode right now. You can still continue and verify later.',
      detail: err.message,
    });
  }
});

router.get('/:username', async (req, res) => {
  const username = req.params.username?.trim();
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  try {
    const json = await queryLeetCode(USER_PROFILE_QUERY, { username });
    const user = json?.data?.matchedUser;
    if (!user) {
      return res.status(404).json({ error: `LeetCode user "${username}" not found.` });
    }

    const ac = user.submitStats?.acSubmissionNum || [];
    const getCount = (diff) => ac.find((item) => item.difficulty === diff)?.count || 0;

    const allTags = [
      ...(user.tagProblemCounts?.fundamental || []),
      ...(user.tagProblemCounts?.intermediate || []),
      ...(user.tagProblemCounts?.advanced || []),
    ]
      .sort((a, b) => b.problemsSolved - a.problemsSolved)
      .slice(0, 12);

    let calendarObj = {};
    try {
      calendarObj = JSON.parse(user.userCalendar?.submissionCalendar || '{}');
    } catch {
      calendarObj = {};
    }

    const contest = json?.data?.userContestRanking;

    return res.json({
      isLive: true,
      username: user.username,
      realName: user.profile?.realName || user.username,
      avatar: user.profile?.userAvatar || null,
      totalSolved: getCount('All'),
      easySolved: getCount('Easy'),
      mediumSolved: getCount('Medium'),
      hardSolved: getCount('Hard'),
      streak: user.userCalendar?.streak || 0,
      totalActiveDays: user.userCalendar?.totalActiveDays || 0,
      contestRating: Math.round(contest?.rating || 0),
      globalRank: contest?.globalRanking || user.profile?.ranking || 0,
      contestsAttended: contest?.attendedContestsCount || 0,
      topPercentage: contest?.topPercentage || null,
      languages: (user.languageProblemCount || [])
        .sort((a, b) => b.problemsSolved - a.problemsSolved)
        .slice(0, 6),
      topicStats: allTags,
      badges: (user.badges || []).slice(0, 8),
      recentSubmissions: (json?.data?.recentAcSubmissionList || []).map((s) => ({
        id: s.id,
        title: s.title,
        titleSlug: s.titleSlug,
        lang: s.lang,
        timestamp: Number(s.timestamp) * 1000,
      })),
      submissionCalendar: calendarObj,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      isLive: false,
      unavailable: true,
      error: 'LeetCode GraphQL service is currently unreachable.',
      detail: err.message,
    });
  }
});

export default router;
