import api from "./api";

const pyqService = {
  getPYQs: async (params = {}) => {
    const response = await api.get("/student/pyq", { params });
    return response.data;
  },

  getPYQ: async (id) => {
    const response = await api.get(`/student/pyq/${id}`);
    return response.data;
  },

  completePYQ: async (id, payload) => {
    const response = await api.post(`/student/pyq/${id}/complete`, payload);
    return response.data;
  },

  getPYQReview: async (id) => {
    const response = await api.get(`/student/pyq/${id}/review`);
    return response.data;
  },
};

export default pyqService;
