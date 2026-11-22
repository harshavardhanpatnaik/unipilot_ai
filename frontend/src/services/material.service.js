import apiClient from './api.js';

/**
 * Material Service for Frontend
 *
 * Implements syllabus and previous question paper uploads and management.
 */
export async function uploadMaterialFile(subjectId, file, fileType = 'syllabus') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileType', fileType);
  formData.append('subjectId', subjectId);

  const response = await apiClient.post(`/materials/upload/${subjectId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function uploadMaterialText(subjectId, { originalFilename, fileType, textContent, examYear }) {
  const response = await apiClient.post(`/materials/upload/${subjectId}`, {
    subjectId,
    originalFilename,
    fileType,
    textContent,
    examYear,
  });
  return response.data;
}

export async function getMaterials(subjectId) {
  const response = await apiClient.get(`/materials/subject/${subjectId}`);
  return response.data || [];
}

export async function deleteMaterial(materialId) {
  const response = await apiClient.delete(`/materials/${materialId}`);
  return response.data;
}

export default {
  uploadMaterialFile,
  uploadMaterialText,
  getMaterials,
  deleteMaterial,
};

