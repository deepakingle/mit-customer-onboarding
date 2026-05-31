const BASE_URL = '/api/v1/customers';

/**
 * Handles an error response by attempting to parse the body as ApiErrorResponse JSON.
 * If parsing fails, throws a generic error with the HTTP status.
 *
 * @param {Response} response - The fetch Response object with response.ok === false
 */
async function handleErrorResponse(response) {
  try {
    const errorBody = await response.json();
    throw errorBody;
  } catch (e) {
    // If the thrown value is already our parsed error body, re-throw it
    if (e && typeof e === 'object' && 'status' in e) {
      throw e;
    }
    // JSON parsing failed — throw a generic error with the HTTP status
    throw new Error(`HTTP error ${response.status}`);
  }
}

/**
 * GET /api/v1/customers/
 * Returns an array of customer objects.
 *
 * @returns {Promise<Array>} Array of customer response objects
 */
export async function getCustomers() {
  const response = await fetch(`${BASE_URL}/`);
  if (!response.ok) {
    await handleErrorResponse(response);
  }
  return response.json();
}

/**
 * POST /api/v1/customers/
 * Creates a new customer record.
 *
 * @param {Object} data - Customer request payload
 * @returns {Promise<Object>} The created customer object
 */
export async function createCustomer(data) {
  const response = await fetch(`${BASE_URL}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    await handleErrorResponse(response);
  }
  return response.json();
}

/**
 * PUT /api/v1/customers/{id}
 * Updates an existing customer record.
 *
 * @param {number|string} id - The customer ID to update
 * @param {Object} data - Updated customer request payload
 * @returns {Promise<Object>} The updated customer object
 */
export async function updateCustomer(id, data) {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    await handleErrorResponse(response);
  }
  return response.json();
}

/**
 * DELETE /api/v1/customers/{id}
 * Deletes a customer record. Returns null on 204 No Content.
 *
 * @param {number|string} id - The customer ID to delete
 * @returns {Promise<null>} null on successful deletion
 */
export async function deleteCustomer(id) {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    await handleErrorResponse(response);
  }
  // 204 No Content — no body to parse
  return null;
}
