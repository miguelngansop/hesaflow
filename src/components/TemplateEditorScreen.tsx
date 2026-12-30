import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { errorMessage } from '../lib/errors';
import { templateService } from '../services/templateService';
import type { DocumentTemplate } from '../types/template';
import TemplateStudio from './template-studio/TemplateStudio';
import EmptyState from './ui/EmptyState';
import FullPageSpinner from './ui/FullPageSpinner';

/** Loads the template of the address, then opens it in the studio. */
const TemplateEditorScreen: React.FC = () => {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [template, setTemplate] = useState<DocumentTemplate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    setTemplate(null);
    setError(null);
    templateService
      .get(id)
      .then(loaded => !stale && setTemplate(loaded))
      .catch((reason: unknown) => !stale && setError(errorMessage(reason)));
    return () => {
      stale = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <EmptyState
          icon={AlertTriangle}
          title="Modèle indisponible"
          message={error}
          action={
            <Link to="/templates" className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
              Retour aux modèles
            </Link>
          }
        />
      </div>
    );
  }
  if (!template) return <FullPageSpinner />;
  return <TemplateStudio key={template.id} template={template} onBack={() => navigate('/templates')} />;
};

export default TemplateEditorScreen;
