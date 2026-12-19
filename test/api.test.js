const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createApp } = require('../app');

async function client(t) {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const base = `http://127.0.0.1:${server.address().port}`;
  return async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
}

test('reads all todos and a single todo by ID', async (t) => {
  const request = await client(t);
  const all = await request('GET', '/todos');
  assert.equal(all.status, 200);
  assert.equal(all.body.length, 2);
  assert.deepEqual(await request('GET', '/todos/1'), {
    status: 200, body: all.body[0],
  });
  assert.equal((await request('GET', '/todos/999')).status, 404);
  assert.equal((await request('GET', '/todos/1abc')).status, 404);
});

test('POST requires a non-empty task and validates completed', async (t) => {
  const request = await client(t);
  for (const body of [{}, { completed: true }, { task: '' }, { task: '   ' },
    { task: 123 }, { task: 'Read', completed: 'false' }, { task: 'Read', id: 99 }]) {
    assert.equal((await request('POST', '/todos', body)).status, 400);
  }
  assert.equal((await request('GET', '/todos')).body.length, 2);
  assert.deepEqual(await request('POST', '/todos', { task: '  Test API  ' }), {
    status: 201, body: { id: 3, task: 'Test API', completed: false },
  });
});

test('filters active and completed todos', async (t) => {
  const request = await client(t);
  await request('PATCH', '/todos/1', { completed: true });
  await request('POST', '/todos', { task: 'Review', completed: true });
  const active = await request('GET', '/todos/active');
  const completed = await request('GET', '/todos/completed');
  assert.equal(active.status, 200);
  assert.deepEqual(active.body.map((todo) => todo.id), [2]);
  assert.equal(completed.status, 200);
  assert.deepEqual(completed.body.map((todo) => todo.id), [1, 3]);
});

test('PATCH changes only supplied fields and PUT replaces editable fields', async (t) => {
  const request = await client(t);
  assert.deepEqual((await request('PATCH', '/todos/1', { completed: true })).body,
    { id: 1, task: 'Learn Node.js', completed: true });
  assert.equal((await request('PATCH', '/todos/1', { id: 8 })).status, 400);
  assert.equal((await request('PUT', '/todos/1', { task: 'New' })).status, 400);
  assert.deepEqual(await request('PUT', '/todos/1', { task: 'New', completed: false }),
    { status: 200, body: { id: 1, task: 'New', completed: false } });
  assert.equal((await request('PATCH', '/todos/999', { task: 'New' })).status, 404);
});

test('DELETE removes a todo and IDs are never reused', async (t) => {
  const request = await client(t);
  const first = await request('POST', '/todos', { task: 'First' });
  assert.deepEqual(await request('DELETE', '/todos/3'), { status: 204, body: null });
  assert.equal((await request('DELETE', '/todos/3')).status, 404);
  assert.equal((await request('GET', '/todos/3')).status, 404);
  const second = await request('POST', '/todos', { task: 'Second' });
  assert.ok(second.body.id > first.body.id);
});

test('malformed JSON returns 400', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/todos`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid JSON' });
});
