import { API_BASE } from '../constants.js';

async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  if (config.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  const response = await fetch(url, config);

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorData.message || errorMessage;
    } catch {
      // Response body is not JSON, use default message
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

export const api = {
  getInventory() {
    return fetchAPI('/inventory');
  },

  addItem(item) {
    return fetchAPI('/inventory', {
      method: 'POST',
      body: item,
    });
  },

  updateItem(id, item) {
    return fetchAPI(`/inventory/${id}`, {
      method: 'PUT',
      body: item,
    });
  },

  deleteItem(id) {
    return fetchAPI(`/inventory/${id}`, {
      method: 'DELETE',
    });
  },

  uploadCsv(csvText, filename) {
    return fetchAPI('/inventory/csv', {
      method: 'POST',
      body: { csv: csvText, filename },
    });
  },

  downloadSampleCsv() {
    return fetchAPI('/inventory/csv/sample');
  },

  loadDemo() {
    return fetchAPI('/inventory/demo', {
      method: 'POST',
    });
  },

  clearAll() {
    return fetchAPI('/inventory', {
      method: 'DELETE',
    });
  },

  generatePromo(itemsOrIds, language = 'en', regenerate = false) {
    const payload = { language, regenerate };
    if (Array.isArray(itemsOrIds) && itemsOrIds.length > 0 && typeof itemsOrIds[0] === 'object') {
      payload.items = itemsOrIds;
    } else if (Array.isArray(itemsOrIds)) {
      payload.itemIds = itemsOrIds;
    }
    return fetchAPI('/promo/generate', {
      method: 'POST',
      body: payload,
    });
  },

  healthCheck() {
    return fetchAPI('/health');
  },
};

export default api;
