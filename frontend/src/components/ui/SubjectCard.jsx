import React from 'react';
import { BookOpen, Calendar, Clock, Trash2, ArrowRight } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from './index';

/**
 * SubjectCard - Tactile Claymorphism subject/workspace card component.
 */
export function SubjectCard({ subject, onDelete, onNavigate }) {
  const { _id, name, code, description, examDate, dailyStudyHours } = subject;

  return (
    <Card hoverable padding="none" className="flex flex-col justify-between overflow-hidden clay-reveal">
      <div className="p-6">
        <CardHeader>
          <CardTitle icon={BookOpen}>
            <div className="flex items-center justify-between gap-2 w-full">
              <h3 className="text-base font-bold text-clay-forest truncate">
                {name}
              </h3>
              {code && <Badge variant="sage">{code}</Badge>}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {description ? (
            <p className="text-xs text-clay-olive line-clamp-2">
              {description}
            </p>
          ) : (
            <p className="text-xs text-clay-olive/70 italic">
              No course description provided.
            </p>
          )}

          <div className="clay-recessed-ivory p-3 space-y-1.5 text-xs text-clay-forest">
            {examDate && (
              <div className="flex items-center gap-2 font-semibold">
                <Calendar className="w-3.5 h-3.5 text-clay-terracotta flex-shrink-0" />
                <span>Exam: {new Date(examDate).toLocaleDateString()}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-clay-olive font-medium">
              <Clock className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{dailyStudyHours || 3} hrs daily study target</span>
            </div>
          </div>
        </CardContent>
      </div>

      <div className="px-6 py-4 bg-clay-ivoryDeep/55 border-t border-clay-forest/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onDelete(_id, name)}
          className="text-xs font-semibold text-clay-olive hover:text-clay-terracottaDeep transition-colors flex items-center gap-1.5"
          title="Delete Subject"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
        <Button
          variant="primary"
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
