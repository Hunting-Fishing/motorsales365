import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, ExternalLink, FlaskConical } from 'lucide-react';
import { INSPECTION_FORMS } from '@/config/inspectionFormRegistry';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function InspectionFormLibrary() {
  const navigate = useNavigate();

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <ClipboardCheck className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Digital Inspection Forms</h1>
        </div>
        <p className="mt-2 text-muted-foreground">
          Review the first form families before they are connected to production records and evidence storage.
        </p>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-semibold"><FlaskConical className="h-4 w-4" />Prototype mode</div>
        <p className="mt-1">These forms save drafts only in this browser. They do not write to Supabase or modify work orders yet.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {INSPECTION_FORMS.map((form) => (
          <Card key={form.slug} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle>{form.name}</CardTitle>
                <Badge variant="outline">Prototype</Badge>
              </div>
              <CardDescription>{form.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="text-sm"><span className="font-medium">Category:</span> {form.category}</div>
              <div className="flex flex-wrap gap-2">
                {form.capabilities.map((capability) => <Badge key={capability} variant="secondary">{capability}</Badge>)}
              </div>
              <Button className="mt-auto" onClick={() => navigate(`/inspection-forms/${form.slug}`)}>
                Open Form <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

