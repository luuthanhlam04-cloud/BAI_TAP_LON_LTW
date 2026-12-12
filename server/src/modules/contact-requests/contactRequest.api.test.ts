import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../app';
import { ERROR_CODES } from '../../utils/errorCodes';

describe('Contact request rate limit', () => {
  it('limits unauthenticated contact submissions to ten requests per hour and IP', async () => {
    let response: request.Response | undefined;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      response = await request(app).post('/api/v1/contact-requests').send({});
    }

    expect(response?.status).toBe(429);
    expect(response?.body.error.code).toBe(ERROR_CODES.CONTACT_REQUEST_RATE_LIMITED);
  });
});
