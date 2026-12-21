# Guide: Soumission d'Avancement de Projet (Web)

## Problème Identifié
La soumission d'avancement dans le web ne fonctionnait pas car:
1. **Workflow insuffisamment clair** - Les utilisateurs ne savaient pas qu'il fallait d'abord sauvegarder un brouillon avant de soumettre
2. **Erreurs non affichées** - Les messages d'erreur n'étaient pas visibles sur la page
3. **Statut du projet** - L'interface n'indiquait pas clairement si le projet était éligible pour le suivi

## Corrections Appliquées

### 1. Interface Utilisateur Améliorée
- ✅ Ajout de messages d'alerte clairs si le projet n'est pas au bon statut (ACTIVE, FUNDED, CLOSED)
- ✅ Affichage détaillé des erreurs (sauvegarde et soumission) en haut du formulaire
- ✅ Workflow en 2 étapes clair avec instructions visuelles
- ✅ Messages de feedback détaillés lors de chaque action

### 2. Workflow Simplifié
```
📋 Étape 1: Sauvegarder votre avancement
   └─ Remplissez le formulaire (statut, %, dates, commentaire)
   └─ Cliquez sur "Sauvegarder brouillon"
   └─ ✓ Statut change à "DRAFT"

📤 Étape 2: Soumettre pour validation
   └─ Le bouton "Soumettre" devient actif après étape 1
   └─ Cliquez sur "Soumettre a validation admin"
   └─ ✓ Statut change à "SUBMITTED"
   └─ Admin recevra une notification
```

## Comment Utiliser

### Pour Soumettre un Avancement:

1. **Allez à vos projets** → Cliquez sur celui qui est ACTIVE/FUNDED/CLOSED
2. **Remplissez le formulaire:**
   - Statut d'exécution (Non démarré / En cours / Terminé / Bloqué)
   - % d'avancement (0-100)
   - Date de début réelle (optionnel)
   - Date de fin estimée (optionnel)
   - Commentaire détaillé

3. **Cliquez "Sauvegarder brouillon"** (Étape 1)
   - Le brouillon est sauvegardé
   - Vous verrez: ✓ Brouillon sauvegardé

4. **Cliquez "Soumettre a validation admin"** (Étape 2)
   - Admin recevra une notification
   - Vous verrez: ✓ Mise a jour soumise

### Statuts Possibles d'une Mise à Jour:
- **DRAFT** - Brouillon sauvegardé, pas encore soumis
- **SUBMITTED** - Soumis a l'admin, en attente de validation
- **APPROVED** - Accepté par l'admin ✓
- **REJECTED** - Rejeté par l'admin, vous pouvez soumettre une nouvelle version

## Conditions Requises

✅ **Votre projet doit être:**
- ACTIVE (Accepté, en cours de financement)
- FUNDED (Financement complété)
- CLOSED (Finalisé)

❌ **Ne peut pas soumettre si:**
- Projet en DRAFT (pas approuvé)
- Projet PENDING_APPROVAL (en attente)
- Projet REJECTED (projet refusé)

## Dépannage

**Le bouton "Soumettre" reste désactivé?**
→ Assurez-vous que vous avez d'abord cliqué "Sauvegarder brouillon"

**Erreur: "Le suivi d'avancement est disponible apres acceptation/financement"?**
→ Votre projet n'est pas au bon statut. Attendez que l'admin l'approuve.

**Erreur "Project not found"?**
→ Vérifiez que vous accédez avec le bon compte (porteur du projet)

**Erreur lors de la soumission?**
→ Vérifiez que:
  - Le brouillon a bien été sauvegardé
  - Le formulaire n'est pas vide
  - Vous êtes connecté

## Architecture

**Frontend (Web):**
- Page: `web/src/app/(dashboard)/owner/projects/[id]/page.tsx`
- État: gestion clara avec erreurs (`draftError`, `submitError`)
- Mutations React Query pour sauvegarde/soumission

**Backend:**
- Routes: `/projects/mine/:id/progress-updates` (CREATE)
- Routes: `/projects/mine/:id/progress-updates/:updateId/submit` (SUBMIT)
- Service: `createProjectProgressUpdateDraft()`, `submitProjectProgressUpdate()`
- Validation: Vérification du statut du projet (ACTIVE/FUNDED/CLOSED)

**Base de données:**
- Table: `AdminActionLog` (stocke les mises à jour)
- Stockée en JSON: détails complets (statut, %, dates, commentaire, etc.)
