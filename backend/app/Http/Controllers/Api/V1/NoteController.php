<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreNoteRequest;
use App\Http\Resources\NoteResource;
use App\Models\Client;
use App\Models\Note;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class NoteController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'client_id' => ['nullable', 'uuid', 'exists:clients,id'],
        ]);

        $query = Note::with(['task', 'client'])->latest('created_at');

        if ($request->filled('client_id')) {
            $client = Client::findOrFail((string) $request->string('client_id'));
            $this->authorize('view', $client);
            $query->where('client_id', $client->id);
        }

        return NoteResource::collection($query->paginate(10));
    }

    public function store(StoreNoteRequest $request)
    {
        $data = $request->validated();
        $client = Client::findOrFail($data['client_id']);
        $this->authorize('view', $client);

        $task = isset($data['task_id']) ? Task::findOrFail($data['task_id']) : null;
        if ($task && $task->client_id !== $client->id) {
            throw ValidationException::withMessages(['task_id' => 'The task must belong to this client.']);
        }

        if (! $task && blank($data['note_text'] ?? null) && ! isset($data['actual_time_choice'])) {
            throw ValidationException::withMessages(['note_text' => 'Add a note or time reflection.']);
        }

        $plannedTime = $task?->duration ?? ($data['planned_time'] ?? null);
        if ($task && isset($data['task_occurrence_date'])) {
            $exception = $task->occurrenceExceptions()
                ->whereDate('occurrence_date', $data['task_occurrence_date'])
                ->first();
            $plannedTime = $exception?->duration ?? $plannedTime;
        }
        $actualTime = $data['actual_time_choice'] ?? null;
        $data['planned_time'] = $plannedTime;
        $data['was_time_as_planned'] = $actualTime === null || $plannedTime === null
            ? null
            : ($actualTime < $plannedTime ? 'under' : ($actualTime > $plannedTime ? 'over' : 'as_planned'));

        $note = Note::create($data);
        $note->load('task');

        return (new NoteResource($note))->response()->setStatusCode(201);
    }
}
