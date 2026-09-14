<?php

namespace App\Contracts;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Model;

interface ArchiveRepositoryInterface
{
    /** @param array<string, mixed> $filters */
    public function listArchivable(User $user, array $filters): LengthAwarePaginator;

    public function findArchivable(User $user, string $entityType, string $id): Model;

    /** @param array<int, string> $ids */
    public function archive(User $user, string $entityType, array $ids): int;

    /** @param array<int, string> $ids */
    public function restore(User $user, string $entityType, array $ids): int;

    /** @param array<int, string> $ids */
    public function permanentlyDelete(User $user, string $entityType, array $ids): int;
}
