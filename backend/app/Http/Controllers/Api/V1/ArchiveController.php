<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\ArchiveRepositoryInterface;
use App\Http\Controllers\Controller;
use App\Http\Requests\ArchiveIndexRequest;
use App\Http\Requests\ArchiveRecordsRequest;
use App\Http\Resources\ArchiveRecordDetailResource;
use App\Http\Resources\ArchiveRecordResource;
use Illuminate\Validation\ValidationException;

class ArchiveController extends Controller
{
    public function __construct(private readonly ArchiveRepositoryInterface $archiveRepository) {}

    public function index(ArchiveIndexRequest $request)
    {
        return ArchiveRecordResource::collection(
            $this->archiveRepository->listArchivable($request->user(), $request->validated()),
        );
    }

    public function show(ArchiveIndexRequest $request, string $entityType, string $id)
    {
        return new ArchiveRecordDetailResource(
            $this->archiveRepository->findArchivable($request->user(), $entityType, $id),
            $entityType,
        );
    }

    public function archive(ArchiveRecordsRequest $request)
    {
        $data = $request->validated();

        return response()->json([
            'affected' => $this->archiveRepository->archive($request->user(), $data['entity_type'], $data['ids']),
        ]);
    }

    public function restore(ArchiveRecordsRequest $request)
    {
        $data = $request->validated();

        return response()->json([
            'affected' => $this->archiveRepository->restore($request->user(), $data['entity_type'], $data['ids']),
        ]);
    }

    public function destroy(ArchiveRecordsRequest $request)
    {
        $data = $request->validated();
        if (! ($data['confirmed'] ?? false)) {
            throw ValidationException::withMessages([
                'confirmed' => ['Permanent deletion requires confirmed: true.'],
            ]);
        }

        return response()->json([
            'affected' => $this->archiveRepository->permanentlyDelete($request->user(), $data['entity_type'], $data['ids']),
        ]);
    }
}
