import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Badge,
  EmptyState,
  Modal,
  Input,
  Alert,
  Spinner,
  PageHeader,
  SubjectCard,
} from '../components/ui';
import subjectService from '../services/subject.service.js';

export function SubjectsPage() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [description, setDescription] = useState('');
  const [examDate, setExamDate] = useState('');
  const [dailyStudyHours, setDailyStudyHours] = useState(3);
  const [formError, setFormError] = useState('');

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await subjectService.getSubjects();
      setSubjects(data);
    } catch (err) {
      setError(err.message || 'Failed to load academic subjects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!subjectName.trim()) {
      setFormError('Subject title is required.');
      return;
    }

    try {
      setCreating(true);
      setFormError('');
      await subjectService.createSubject({
        name: subjectName.trim(),
        code: subjectCode.trim() || undefined,
        description: description.trim() || undefined,
        examDate: examDate || undefined,
        dailyStudyHours: Number(dailyStudyHours) || 3,
      });

      setSubjectName('');
      setSubjectCode('');
      setDescription('');
      setExamDate('');
      setDailyStudyHours(3);
      setIsModalOpen(false);
      await fetchSubjects();
    } catch (err) {
      setFormError(err.message || 'Failed to create subject.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSubject = async (subjectId, subjectName) => {
    if (!window.confirm(`Are you sure you want to delete "${subjectName}" and all associated study materials?`)) {
      return;
    }

    try {
      await subjectService.deleteSubject(subjectId);
      await fetchSubjects();
    } catch (err) {
      setError(err.message || 'Failed to delete subject.');
    }
  };

  const handleNavigate = (subjectId) => {
    navigate(`/exam-rescue?subjectId=${subjectId}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="My Subjects"
        subtitle="Organize your academic courses, lecture files, and exam prep workspaces."
        icon={BookOpen}
        badge="Academic Workspace"
        actionLabel="Add Subject"
        onAction={() => {
          setFormError('');
          setIsModalOpen(true);
        }}
      />

      {error && (
        <Alert variant="danger" title="Error loading subjects" dismissible onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-16">
          <Spinner size="lg" text="Loading subjects..." />
        </div>
      ) : subjects.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={BookOpen}
              title="No subjects registered yet"
              description="Create a subject workspace to organize your syllabus documents, past question papers, and study schedules."
              actionLabel="Add Your First Subject"
              onAction={() => {
                setFormError('');
                setIsModalOpen(true);
              }}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject._id}
              subject={subject}
              onDelete={handleDeleteSubject}
              onNavigate={handleNavigate}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => !creating && setIsModalOpen(false)}
        title="Add New Subject"
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          {formError && (
            <Alert variant="danger" dismissible onDismiss={() => setFormError('')}>
              {formError}
            </Alert>
          )}

          <Input
            label="Subject Name"
            placeholder="e.g. Distributed Systems"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="Course Code (Optional)"
            placeholder="e.g. CS450"
            value={subjectCode}
            onChange={(e) => setSubjectCode(e.target.value)}
          />

          <div>
            <label className="block text-xs font-semibold text-content-primary mb-1">
              Course Description (Optional)
            </label>
            <textarea
              rows={2}
              className="w-full px-3 py-2 text-sm rounded-lg border border-cloud-border bg-cloud-white text-content-primary focus:outline-none focus:ring-2 focus:ring-cobalt-400 focus:border-transparent transition-all resize-y"
              placeholder="e.g. Focus on consensus, fault tolerance, and distributed state machines"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Exam Date (Optional)"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
            />

            <Input
              label="Daily Available Hours"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={dailyStudyHours}
              onChange={(e) => setDailyStudyHours(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-cloud-border">
            <Button
              type="button"
              variant="outline"
              disabled={creating}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default SubjectsPage;