import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { 
  Loader, 
  Plus, 
  Trash2, 
  Pencil, 
  Clock, 
  Users, 
  MapPin, 
  ShieldAlert, 
  Tag, 
  Layers,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getActivities, createActivity, deleteActivity, updateActivity, Activity, NewActivityData } from './activityApi';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import toast from 'react-hot-toast';

const ActivityForm = ({ 
  onCancel, 
  isPending, 
  onSubmit, 
  initialData 
}: { 
  onCancel: () => void; 
  isPending: boolean; 
  onSubmit: (data: NewActivityData) => void; 
  initialData?: Activity | null; 
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#4F46E5',
    category: 'Tous publics',
    duration_minutes: '',
    max_participants: '',
    location: '',
    requirements: '',
    price_info: '',
    status: 'Actif'
  });

  const isEditMode = !!initialData;

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        description: initialData.description || '',
        color: initialData.color || '#4F46E5',
        category: initialData.category || 'Tous publics',
        duration_minutes: initialData.duration_minutes !== null ? String(initialData.duration_minutes) : '',
        max_participants: initialData.max_participants !== null ? String(initialData.max_participants) : '',
        location: initialData.location || '',
        requirements: initialData.requirements || '',
        price_info: initialData.price_info || '',
        status: initialData.status || 'Actif'
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      name: formData.name,
      description: formData.description || null,
      color: formData.color,
      category: formData.category || 'Tous publics',
      duration_minutes: formData.duration_minutes ? Number(formData.duration_minutes) : null,
      max_participants: formData.max_participants ? Number(formData.max_participants) : null,
      location: formData.location || null,
      requirements: formData.requirements || null,
      price_info: formData.price_info || null,
      status: formData.status || 'Actif'
    });
  };

  return (
    <Card className="p-6 mb-8 border border-gray-200 shadow-md bg-white">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="text-xl font-bold text-gray-900">
            {isEditMode ? "Modifier l'Activité" : "Créer une nouvelle Activité"}
          </h2>
          <p className="text-sm text-gray-500">
            Renseignez tous les paramètres pour informer au mieux les membres de votre club.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name" className="text-gray-700 font-semibold">Nom de l'activité *</Label>
            <Input id="name" name="name" value={formData.name} onChange={handleChange} required placeholder="Ex: Tennis de table, Judo, Aquagym..." className="mt-1" />
          </div>

          <div>
            <Label htmlFor="category" className="text-gray-700 font-semibold">Public ciblé / Catégorie</Label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
            >
              <option value="Tous publics">Tous publics</option>
              <option value="Adultes">Adultes</option>
              <option value="Jeunes (Ado/Enfant)">Jeunes (Ado/Enfant)</option>
              <option value="Séniors">Séniors</option>
              <option value="Compétition">Compétition</option>
              <option value="Loisir">Loisir</option>
            </select>
          </div>

          <div>
            <Label htmlFor="duration_minutes" className="text-gray-700 font-semibold">Durée type (en minutes)</Label>
            <Input id="duration_minutes" name="duration_minutes" type="number" min="1" value={formData.duration_minutes} onChange={handleChange} placeholder="Ex: 60" className="mt-1" />
          </div>

          <div>
            <Label htmlFor="max_participants" className="text-gray-700 font-semibold">Capacité max d'adhérents par séance</Label>
            <Input id="max_participants" name="max_participants" type="number" min="1" value={formData.max_participants} onChange={handleChange} placeholder="Ex: 15 (laisser vide pour illimité)" className="mt-1" />
          </div>

          <div>
            <Label htmlFor="location" className="text-gray-700 font-semibold">Lieu de pratique habituel</Label>
            <Input id="location" name="location" value={formData.location} onChange={handleChange} placeholder="Ex: Salle Omnisports, Court Central, Dojang..." className="mt-1" />
          </div>

          <div>
            <Label htmlFor="status" className="text-gray-700 font-semibold">Statut de fonctionnement</Label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
            >
              <option value="Actif">🟢 Actif</option>
              <option value="Inactif">🔴 Inactif</option>
              <option value="En pause">🟡 En pause</option>
            </select>
          </div>

          <div>
            <Label htmlFor="requirements" className="text-gray-700 font-semibold">Matériel requis / Prérequis</Label>
            <Input id="requirements" name="requirements" value={formData.requirements} onChange={handleChange} placeholder="Ex: Chaussures de salle, Kimono, Gourde, Raquette..." className="mt-1" />
          </div>

          <div>
            <Label htmlFor="price_info" className="text-gray-700 font-semibold">Informations tarifaires spécifiques</Label>
            <Input id="price_info" name="price_info" value={formData.price_info} onChange={handleChange} placeholder="Ex: Inclus, Supplément +5€/séance, Licence spécifique..." className="mt-1" />
          </div>
        </div>

        <div>
          <Label htmlFor="description" className="text-gray-700 font-semibold">Description complète</Label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-950"
            rows={3}
            placeholder="Détaillez le programme, les bienfaits et l'organisation générale de l'activité..."
          />
        </div>

        <div className="flex items-center gap-4">
          <div>
            <Label htmlFor="color" className="text-gray-700 font-semibold block">Couleur d'identification visuelle</Label>
            <div className="flex items-center gap-3 mt-1">
              <Input id="color" name="color" type="color" value={formData.color} onChange={handleChange} className="w-16 h-10 p-1 cursor-pointer" />
              <span className="text-sm text-gray-500 font-mono font-medium">{formData.color}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? (isEditMode ? 'Enregistrement...' : 'Création...') : (isEditMode ? 'Enregistrer les modifications' : 'Créer l\'activité')}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export interface ActivitiesListProps {
  hideHeader?: boolean;
}

export function ActivitiesList({ hideHeader = false }: ActivitiesListProps) {
  const { token } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [activityToEdit, setActivityToEdit] = useState<Activity | null>(null);
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(null);
  const queryClient = useQueryClient();

  const { data: activities, isLoading: loading } = useQuery({
    queryKey: ['activities'],
    queryFn: () => {
      if (!token) return Promise.resolve([]);
      return getActivities(token);
    },
    enabled: !!token,
  });

  const { mutate: handleCreate, isPending: isCreating } = useMutation({
    mutationFn: (newActivity: NewActivityData) => {
      if (!token) throw new Error('Authentication token is missing.');
      return createActivity({ activityData: newActivity, token });
    },
    onSuccess: () => {
      toast.success('Activité créée avec succès !');
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      setShowForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la création.');
    },
  });

  const { mutate: handleUpdate, isPending: isUpdating } = useMutation({
    mutationFn: (data: NewActivityData) => {
      if (!token || !activityToEdit) throw new Error('Action impossible.');
      return updateActivity({ activityId: activityToEdit.id, activityData: data, token });
    },
    onSuccess: () => {
      toast.success('Activité mise à jour avec succès !');
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      setActivityToEdit(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Une erreur est survenue lors de la mise à jour.');
    },
  });

  const { mutate: handleDelete, isPending: isDeleting } = useMutation<void, Error, number, { previousActivities: Activity[] | undefined }>({
    mutationFn: (activityId: number) => {
      if (!token) throw new Error('Authentication token is missing.');
      return deleteActivity({ activityId, token });
    },
    onMutate: async (activityId: number) => {
      await queryClient.cancelQueries({ queryKey: ['activities'] });
      const previousActivities = queryClient.getQueryData<Activity[]>(['activities']);
      queryClient.setQueryData<Activity[]>(['activities'], (old) => old?.filter(a => a.id !== activityId));
      setActivityToDelete(null);
      return { previousActivities };
    },
    onSuccess: () => {
      toast.success('Activité supprimée avec succès !');
    },
    onError: (err, variables, context) => {
      toast.error(err.message);
      if (context?.previousActivities) {
        queryClient.setQueryData(['activities'], context.previousActivities);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const handleFormSubmit = (data: NewActivityData) => {
    if (activityToEdit) {
      handleUpdate(data);
    } else {
      handleCreate(data);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hideHeader ? (
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Gérer les Activités</h1>
            <p className="text-sm text-gray-500 mt-1">
              Définissez, modifiez et configurez le catalogue d'activités sportives du club.
            </p>
          </div>
          <Button 
            onClick={() => { setShowForm(!showForm); setActivityToEdit(null); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
          >
            <Plus size={16} className="mr-2" />
            {showForm || activityToEdit ? 'Annuler' : 'Ajouter une activité'}
          </Button>
        </div>
      ) : (
        <div className="flex justify-end">
          <Button 
            onClick={() => { setShowForm(!showForm); setActivityToEdit(null); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
          >
            <Plus size={16} className="mr-2" />
            {showForm || activityToEdit ? 'Annuler' : 'Ajouter une activité'}
          </Button>
        </div>
      )}

      {(showForm || activityToEdit) && (
        <ActivityForm 
          onCancel={() => { setShowForm(false); setActivityToEdit(null); }} 
          isPending={isCreating || isUpdating} 
          onSubmit={handleFormSubmit} 
          initialData={activityToEdit} 
        />
      )}

      {activityToDelete && (
        <ConfirmationDialog
          title="Confirmer la suppression"
          message={`Êtes-vous sûr de vouloir supprimer l'activité "${activityToDelete.name}" ? Cette action est irréversible et affectera potentiellement les séances déjà programmées pour cette activité.`}
          onConfirm={() => handleDelete(activityToDelete.id)}
          onCancel={() => setActivityToDelete(null)}
          isPending={isDeleting}
        />
      )}

      {!activities || activities.length === 0 ? (
        <Card className="p-12 text-center border border-dashed border-gray-300">
          <p className="text-gray-500 font-medium">Aucune activité n'a été configurée pour le moment.</p>
          <p className="text-sm text-gray-400 mt-1">Commencez par ajouter votre première activité sportive avec le bouton ci-dessus !</p>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((activity) => {
            const statusColor = 
              activity.status === 'Actif' || !activity.status ? 'bg-green-100 text-green-800 border-green-200' :
              activity.status === 'Inactif' ? 'bg-red-100 text-red-800 border-red-200' : 
              'bg-amber-100 text-amber-800 border-amber-200';

            return (
              <Card key={activity.id} className="overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between bg-white">
                <div>
                  {/* Top Color Line Accent */}
                  <div className="h-2 w-full" style={{ backgroundColor: activity.color || '#4F46E5' }} />
                  
                  <div className="p-5">
                    {/* Header: Title and Status */}
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 leading-tight">{activity.name}</h3>
                        <span className="inline-flex items-center px-2 py-0.5 mt-1.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                          <Layers size={11} className="mr-1" />
                          {activity.category || 'Tous publics'}
                        </span>
                      </div>
                      
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor}`}>
                        {activity.status || 'Actif'}
                      </span>
                    </div>

                    {/* Description */}
                    {activity.description ? (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3 leading-relaxed">
                        {activity.description}
                      </p>
                    ) : (
                      <p className="text-gray-400 text-sm italic mb-4">Aucune description fournie.</p>
                    )}

                    {/* Metadata Parameters list */}
                    <div className="border-t border-gray-100 pt-3 space-y-2.5 text-sm">
                      {activity.duration_minutes !== null && (
                        <div className="flex items-center text-gray-700">
                          <Clock size={15} className="mr-2 text-indigo-500 shrink-0" />
                          <span><span className="font-semibold text-gray-900">Durée :</span> {activity.duration_minutes} minutes</span>
                        </div>
                      )}
                      
                      {activity.max_participants !== null && (
                        <div className="flex items-center text-gray-700">
                          <Users size={15} className="mr-2 text-indigo-500 shrink-0" />
                          <span><span className="font-semibold text-gray-900">Capacité max :</span> {activity.max_participants} personnes</span>
                        </div>
                      )}
                      
                      {activity.location && (
                        <div className="flex items-center text-gray-700">
                          <MapPin size={15} className="mr-2 text-indigo-500 shrink-0" />
                          <span><span className="font-semibold text-gray-900">Lieu :</span> {activity.location}</span>
                        </div>
                      )}

                      {activity.requirements && (
                        <div className="flex items-start text-gray-700">
                          <ShieldAlert size={15} className="mr-2 text-indigo-500 mt-0.5 shrink-0" />
                          <span><span className="font-semibold text-gray-900">Matériel/Prérequis :</span> {activity.requirements}</span>
                        </div>
                      )}

                      {activity.price_info && (
                        <div className="flex items-center text-gray-700">
                          <Tag size={15} className="mr-2 text-indigo-500 shrink-0" />
                          <span><span className="font-semibold text-gray-900">Tarif :</span> {activity.price_info}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-end gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-gray-600 hover:text-indigo-600 hover:bg-indigo-50"
                    onClick={() => { setActivityToEdit(activity); setShowForm(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  >
                    <Pencil size={14} className="mr-1.5" /> Modifier
                  </Button>
                  <Button
                    variant="ghost" 
                    size="sm" 
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setActivityToDelete(activity)}
                  >
                    <Trash2 size={14} className="mr-1.5" /> Supprimer
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
