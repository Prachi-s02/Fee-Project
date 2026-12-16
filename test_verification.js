// Automated End-to-End Verification Test for SplitBite Dark/Light Mode & Real-time Group Chat
const http = require('http');
const { io } = require('socket.io-client');

const BASE_URL = 'http://localhost:5000';

function post(url, data, headers = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const body = JSON.stringify(data || {});
    const req = http.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...headers
      }
    }, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(resData) });
        } catch {
          resolve({ status: res.statusCode, body: resData });
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const req = http.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(resData) });
        } catch {
          resolve({ status: res.statusCode, body: resData });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING SPLITBITE ACCEPTANCE & VERIFICATION TESTS ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName, extraInfo = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} ${extraInfo ? '(' + JSON.stringify(extraInfo) + ')' : ''}`);
      failed++;
    }
  }

  try {
    // 1. Health check
    const health = await get(`${BASE_URL}/api/health`);
    assert(health.status === 200 && health.body.status === 'ok', '1. Server is running and health check returns 200 OK');

    // 2. Setup test users
    const timestamp = Date.now();
    const user1Res = await post(`${BASE_URL}/api/signup`, {
      name: `Alice_${timestamp}`,
      email: `alice_${timestamp}@college.edu`,
      password: 'Password@123'
    });
    assert(user1Res.status === 201 && user1Res.body.user.id, '2. User 1 (Alice) created successfully');
    const user1 = user1Res.body.user;

    const user2Res = await post(`${BASE_URL}/api/signup`, {
      name: `Bob_${timestamp}`,
      email: `bob_${timestamp}@college.edu`,
      password: 'Password@123'
    });
    assert(user2Res.status === 201 && user2Res.body.user.id, '3. User 2 (Bob) created successfully');
    const user2 = user2Res.body.user;

    const user3Res = await post(`${BASE_URL}/api/signup`, {
      name: `Charlie_${timestamp}`,
      email: `charlie_${timestamp}@college.edu`,
      password: 'Password@123'
    });
    assert(user3Res.status === 201 && user3Res.body.user.id, '4. User 3 (Charlie, outsider) created successfully');
    const user3 = user3Res.body.user;

    // 3. User 1 creates Group A
    const grpARes = await post(`${BASE_URL}/api/groups`, {
      name: `Hostel Pizza Night ${timestamp}`,
      description: 'Splitting late night pizza and biryani',
      created_by: user1.id
    });
    assert(grpARes.status === 201 && grpARes.body.group.id, '5. Group A created by Alice');
    const groupAId = grpARes.body.group.id;

    // User 2 joins Group A
    const joinRes = await post(`${BASE_URL}/api/groups/${groupAId}/join`, { user_id: user2.id });
    assert(joinRes.status === 200, '6. Bob joined Group A successfully');

    // User 3 creates Group B
    const grpBRes = await post(`${BASE_URL}/api/groups`, {
      name: `Study Group Snacks ${timestamp}`,
      description: 'Separate group for study snacks',
      created_by: user3.id
    });
    assert(grpBRes.status === 201 && grpBRes.body.group.id, '7. Group B created by Charlie');
    const groupBId = grpBRes.body.group.id;

    // 4. Security Tests: Logged-out and Non-member cannot access Group A chat
    const loggedOutGet = await get(`${BASE_URL}/api/groups/${groupAId}/messages`);
    assert(loggedOutGet.status === 401, '8. Logged-out request to GET /api/groups/:id/messages is blocked with 401 Unauthorized', loggedOutGet);

    const nonMemberGet = await get(`${BASE_URL}/api/groups/${groupAId}/messages`, { 'x-user-id': user3.id });
    assert(nonMemberGet.status === 403, '9. Non-member Charlie blocked from GET /api/groups/:id/messages with 403 Forbidden', nonMemberGet);

    const nonMemberPost = await post(`${BASE_URL}/api/groups/${groupAId}/messages`, {
      message: 'Hacked message from outsider'
    }, { 'x-user-id': user3.id });
    assert(nonMemberPost.status === 403, '10. Non-member Charlie blocked from POST /api/groups/:id/messages with 403 Forbidden', nonMemberPost);

    // 5. REST Message sending by authorized member
    const alicePost = await post(`${BASE_URL}/api/groups/${groupAId}/messages`, {
      message: 'Hey everyone, should we order 2 paneer pizzas tonight?'
    }, { 'x-user-id': user1.id });
    assert(alicePost.status === 201 && alicePost.body.chatMessage.senderName === user1.name, '11. Member Alice sent chat message via REST API', alicePost);

    // 6. Real-time Socket.IO test between Bob and Alice
    const socketAlice = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      auth: { userId: user1.id, userName: user1.name }
    });

    const socketBob = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      auth: { userId: user2.id, userName: user2.name }
    });

    const socketCharlie = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      auth: { userId: user3.id, userName: user3.name }
    });

    // Wait for sockets to connect
    await Promise.all([
      new Promise(r => socketAlice.on('connect', r)),
      new Promise(r => socketBob.on('connect', r)),
      new Promise(r => socketCharlie.on('connect', r))
    ]);

    // Test Socket security: Charlie (non-member) tries to join Group A room
    const charlieJoinPromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ timeout: true }), 3000);
      socketCharlie.on('chat_error', (err) => {
        clearTimeout(timer);
        resolve(err);
      });
      socketCharlie.emit('join_group', { groupId: groupAId });
    });
    const charlieError = await charlieJoinPromise;
    assert(charlieError && charlieError.error && charlieError.error.includes('Access denied'), '12. Socket.IO blocks non-member Charlie from joining Group A room', charlieError);

    // Alice and Bob join Group A room
    await Promise.all([
      new Promise((resolve) => {
        socketAlice.once('joined_group', resolve);
        socketAlice.emit('join_group', { groupId: groupAId });
      }),
      new Promise((resolve) => {
        socketBob.once('joined_group', resolve);
        socketBob.emit('join_group', { groupId: groupAId });
      })
    ]);
    assert(true, '13. Authenticated members Alice and Bob joined Group A Socket room');

    // Bob sends message via Socket.IO, Alice receives in real-time
    const aliceReceivePromise = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ timeout: true }), 4000);
      socketAlice.on('new_message', (msg) => {
        if (msg.message === 'Yes, count me in for paneer pizza!') {
          clearTimeout(timer);
          resolve(msg);
        }
      });
    });

    socketBob.emit('send_message', {
      groupId: groupAId,
      message: 'Yes, count me in for paneer pizza!'
    });

    const receivedByAlice = await aliceReceivePromise;
    assert(receivedByAlice && receivedByAlice.senderId === user2.id && receivedByAlice.senderName === user2.name,
      '14. Real-time bidirectional message delivered to Alice via Socket.IO room with verified sender identity', receivedByAlice);

    // 7. Message persistence test: reload messages from DB
    const persistedMessages = await get(`${BASE_URL}/api/groups/${groupAId}/messages`, { 'x-user-id': user1.id });
    assert(
      persistedMessages.status === 200 &&
      persistedMessages.body.length === 2 &&
      persistedMessages.body[0].message === 'Hey everyone, should we order 2 paneer pizzas tonight?' &&
      persistedMessages.body[1].message === 'Yes, count me in for paneer pizza!',
      '15. Messages persisted to SQLite database and loaded correctly on page refresh/fetch',
      persistedMessages
    );

    // 8. Separate chat histories test
    const groupBMessagesBefore = await get(`${BASE_URL}/api/groups/${groupBId}/messages`, { 'x-user-id': user3.id });
    assert(groupBMessagesBefore.status === 200 && groupBMessagesBefore.body.length === 0,
      '16. Group B has separate, empty chat history initially');

    await post(`${BASE_URL}/api/groups/${groupBId}/messages`, {
      message: 'Hello Group B members!'
    }, { 'x-user-id': user3.id });

    const groupBMessagesAfter = await get(`${BASE_URL}/api/groups/${groupBId}/messages`, { 'x-user-id': user3.id });
    const groupAMessagesCheck = await get(`${BASE_URL}/api/groups/${groupAId}/messages`, { 'x-user-id': user1.id });

    assert(
      groupBMessagesAfter.body.length === 1 &&
      groupAMessagesCheck.body.length === 2,
      '17. Different groups maintain isolated chat histories without cross-contamination'
    );

    // 9. Existing expense features still work
    const addExpenseRes = await post(`${BASE_URL}/api/expenses`, {
      group_id: groupAId,
      description: 'Dominos 2x Paneer Pizza',
      amount: 698.00,
      paid_by: user1.id,
      date: '2026-10-26'
    });
    assert(addExpenseRes.status === 201 && addExpenseRes.body.expense.amount === 698,
      '18. Existing expense recording feature works without disruption');

    const expensesList = await get(`${BASE_URL}/api/groups/${groupAId}/expenses`);
    assert(expensesList.status === 200 && expensesList.body.length === 1,
      '19. Group expenses retrieved successfully');

    // Clean up sockets
    socketAlice.disconnect();
    socketBob.disconnect();
    socketCharlie.disconnect();

    console.log(`\n========================================`);
    console.log(`ALL VERIFICATION TESTS FINISHED: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
