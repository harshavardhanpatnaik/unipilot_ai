import React from 'react';
import { BookOpen, Calendar, Clock, Trash2, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from './index';

/**
 * SubjectCard - Reusable subject/workspace card component.
 * Displays subject details with delete action and navigation.
 */
export function SubjectCard({ subject, onDelete, onNavigate }) {
  const { _id, name, code, description, examDate, dailyStudyHours } = subject;

  return (
    <Card className="hover:shadow-md transition-shadow flex flex-col justify-between">
      <div>
        <CardHeader>
          <CardTitle icon={BookOpen}>
            <div className="flex items-center justify-between w-full">
              <h3 className="text-sm font-semibold text-cobalt-950 truncate">
                {name}
              </h3>
              {code && <Badge variant="tangerine">{code}</Badge>}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {description ? (
            <p className="text-xs text-content-secondary line-clamp-2">
              {description}
            </p>
          ) : (
            <p className="text-xs text-content-tertiary italic">
              No course description provided.
            </p>
          )}

          <div className="text-xs text-content-secondary space-y-1.5 pt-2 border-t border-cloud-border">
            {examDate && (
              <div className="flex items-center gap-1.5 text-cobalt-700 font-medium">
                <Calendar className="w-3.5 h-3.5 text-tangerine-600" />
                <span>Exam: {new Date(examDate).toLocaleDateString()}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-content-tertiary" />
              <span>{dailyStudyHours || 3} hrs daily study target</span>
            </div>
          </div>
        </CardContent>
      </div>

      <div className="p-4 bg-cloud-offwhite border-t border-cloud-border rounded-b-xl flex items-center justify-between">
        <button
          type="button"
          onClick={() => onDelete(_id, name)}
          className="text-xs text-content-tertiary hover:text-red-600 transition-colors flex items-center gap-1"
          title="Delete Subject"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
        <Button
          variant="outline"
          size="sm"
          icon={ArrowRight}
          onClick={() => onNavigate(_id)}
        >
          Open
        </Button>
      </div>
    </Card>
  );
}

export default SubjectCard;