import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getInspectionForm } from '@/config/inspectionFormRegistry';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function InspectionFormPrototype() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const form = getInspectionForm(slug);

  if (!form) return <Navigate to="/inspection-forms" replace />;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-muted/30">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-4 py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/inspection-forms')}>
            <ArrowLeft className="mr-2 h-4 w-4" />Form Library
          </Button>
          <div>
            <div className="flex items-center gap-2"><h1 className="font-semibold">{form.name}</h1><Badge variant="outline">Prototype</Badge></div>
            <p className="text-xs text-muted-foreground">Browser-only draft; not connected to production data</p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={form.previewUrl} target="_blank" rel="noreferrer">Open full screen <ExternalLink className="ml-2 h-4 w-4" /></a>
        </Button>
      </div>
      <iframe title={form.name} src={form.previewUrl} className="min-h-[900px] w-full flex-1 border-0 bg-white" />
    </div>
  );
}

