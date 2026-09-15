<?php

namespace App\Repositories;

use App\Contracts\ArchiveRepositoryInterface;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\Task;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

/**
 * Current-database archive store. ArchiveController deliberately depends only
 * on the contract so a dedicated archive database/service can replace this.
 */
class EloquentArchiveRepository implements ArchiveRepositoryInterface
{
    private const ENTITY_TYPES = ['client', 'task', 'expense', 'payment'];

    public function listArchivable(User $user, array $filters): LengthAwarePaginator
    {
        $entityTypes = $filters['entity_types'] ?? self::ENTITY_TYPES;
        $entityTypes = array_values(array_intersect(self::ENTITY_TYPES, $entityTypes));

        if (($filters['owner_id'] ?? $user->id) !== $user->id || $entityTypes === []) {
            return DB::query()
                ->fromSub(DB::query()->selectRaw('null as id')->whereRaw('1 = 0'), 'archive_records')
                ->paginate((int) ($filters['per_page'] ?? 20));
        }

        $archiveRecords = null;
        foreach ($entityTypes as $entityType) {
            $source = $this->listSource($entityType, $user, $filters);
            $archiveRecords = $archiveRecords === null
                ? $source
                : $archiveRecords->unionAll($source);
        }

        return DB::query()
            ->fromSub($archiveRecords, 'archive_records')
            ->orderByRaw('CASE WHEN archived_at IS NULL THEN 1 ELSE 0 END')
            ->orderByDesc('archived_at')
            ->orderBy('label')
            ->paginate((int) ($filters['per_page'] ?? 20));
    }

    public function findArchivable(User $user, string $entityType, string $id): Model
    {
        $record = $this->recordsFor($user, $entityType, [$id])->sole();

        match ($entityType) {
            'client' => $record->load('status'),
            'task' => $record->load(['group', 'priority']),
            default => $record,
        };

        return $record;
    }

    public function archive(User $user, string $entityType, array $ids): int
    {
        return DB::transaction(function () use ($user, $entityType, $ids): int {
            $records = $this->recordsFor($user, $entityType, $ids);
            $archivedAt = now()->format('Y-m-d H:i:s');

            $records->each(function (Model $record) use ($entityType, $archivedAt): void {
                if ($entityType === 'client') {
                    $this->archiveClientRecords($record->id, $archivedAt);
                }

                $record->forceFill(['archived_at' => $archivedAt])->save();
            });

            return $records->count();
        });
    }

    public function restore(User $user, string $entityType, array $ids): int
    {
        return DB::transaction(function () use ($user, $entityType, $ids): int {
            $records = $this->recordsFor($user, $entityType, $ids);

            $records->each(function (Model $record) use ($entityType): void {
                if ($entityType === 'client' && $record->archived_at !== null) {
                    $this->restoreClientRecords(
                        $record->id,
                        $record->archived_at->format('Y-m-d H:i:s'),
                    );
                }

                $record->forceFill([
                    'archived_at' => null,
                    // Restored tasks return to the calendar's unassigned tray.
                    ...($entityType === 'task' ? ['hour' => null] : []),
                ])->save();
            });

            return $records->count();
        });
    }

    public function permanentlyDelete(User $user, string $entityType, array $ids): int
    {
        return DB::transaction(function () use ($user, $entityType, $ids): int {
            return $this->recordsFor($user, $entityType, $ids)
                ->each(fn (Model $record) => $record->forceDelete())
                ->count();
        });
    }

    /** @param array<string, mixed> $filters */
    private function listSource(string $entityType, User $user, array $filters): EloquentBuilder
    {
        $query = match ($entityType) {
            'client' => Client::withoutGlobalScopes()
                ->selectRaw("clients.id, 'client' as entity_type, clients.name as label, clients.archived_at, clients.created_at")
                ->where('clients.user_id', $user->id),
            'task' => Task::withoutGlobalScopes()
                ->selectRaw("tasks_main.id, 'task' as entity_type, COALESCE(tasks_main.title, 'Untitled Task') as label, tasks_main.archived_at, tasks_main.created_at")
                ->whereIn('tasks_main.client_id', $this->ownedClientIds($user)),
            'expense' => Expense::withoutGlobalScopes()
                ->selectRaw("expenses.id, 'expense' as entity_type, COALESCE(expenses.label, 'Expense') as label, expenses.archived_at, expenses.created_at")
                ->where('expenses.user_id', $user->id),
            'payment' => Payment::withoutGlobalScopes()
                ->selectRaw("payments.id, 'payment' as entity_type, COALESCE(payments.label, 'Payment') as label, payments.archived_at, payments.created_at")
                ->where('payments.user_id', $user->id),
        };

        $table = $query->getModel()->getTable();
        $query->whereNull("{$table}.deleted_at");

        if (! ($filters['include_active'] ?? false)) {
            $query->whereNotNull("{$table}.archived_at");
        }

        if (! empty($filters['archived_from'])) {
            $query->whereDate("{$table}.archived_at", '>=', $filters['archived_from']);
        }

        if (! empty($filters['archived_to'])) {
            $query->whereDate("{$table}.archived_at", '<=', $filters['archived_to']);
        }

        if (! empty($filters['search'])) {
            $column = $entityType === 'client' ? 'name' : ($entityType === 'task' ? 'title' : 'label');
            $query->where("{$table}.{$column}", 'like', '%'.$filters['search'].'%');
        }

        return $query->selectRaw("CASE WHEN {$table}.archived_at IS NULL THEN 'active' ELSE 'archived' END as status");
    }

    /** @return EloquentBuilder<Client> */
    private function ownedClientIds(User $user): EloquentBuilder
    {
        return Client::withoutGlobalScopes()
            ->select('id')
            ->where('user_id', $user->id);
    }

    /**
     * A client archive is a group archive. Children already archived on their
     * own keep their original timestamp and are not later restored by the
     * client restore operation.
     */
    private function archiveClientRecords(string $clientId, string $archivedAt): void
    {
        foreach ([Task::class, Expense::class, Payment::class] as $model) {
            $model::withoutGlobalScopes()
                ->where('client_id', $clientId)
                ->whereNull('deleted_at')
                ->whereNull('archived_at')
                ->update([
                    'archived_at' => $archivedAt,
                    'updated_at' => now(),
                ]);
        }
    }

    private function restoreClientRecords(string $clientId, string $archivedAt): void
    {
        foreach ([Task::class, Expense::class, Payment::class] as $model) {
            $model::withoutGlobalScopes()
                ->where('client_id', $clientId)
                ->whereNull('deleted_at')
                ->where('archived_at', $archivedAt)
                ->update([
                    'archived_at' => null,
                    'updated_at' => now(),
                ]);
        }
    }

    /** @param array<int, string> $ids @return \Illuminate\Database\Eloquent\Collection<int, Model> */
    private function recordsFor(User $user, string $entityType, array $ids)
    {
        if (! in_array($entityType, self::ENTITY_TYPES, true)) {
            throw (new ModelNotFoundException)->setModel(Model::class);
        }

        $query = match ($entityType) {
            'client' => Client::withoutGlobalScopes()->withTrashed()->where('user_id', $user->id),
            'task' => Task::withoutGlobalScopes()->withTrashed()->whereIn('client_id', $this->ownedClientIds($user)),
            'expense' => Expense::withoutGlobalScopes()->withTrashed()->where('user_id', $user->id),
            'payment' => Payment::withoutGlobalScopes()->withTrashed()->where('user_id', $user->id),
        };

        $records = $query->whereNull('deleted_at')->whereIn('id', $ids)->get();
        if ($records->count() !== count($ids)) {
            throw (new ModelNotFoundException)->setModel($query->getModel()::class, $ids);
        }

        return $records;
    }
}
