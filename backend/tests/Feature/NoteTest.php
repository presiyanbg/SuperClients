<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Note;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\StatusLookupSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NoteTest extends TestCase
{
    use RefreshDatabase;

    public function test_completion_note_copies_task_duration_and_derives_time_outcome(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create(['client_id' => $client->id, 'duration' => 2]);

        $response = $this->postJson('/api/v1/notes', [
            'client_id' => $client->id,
            'task_id' => $task->id,
            'actual_time_choice' => 2.5,
            'note_text' => 'Needed an extra revision.',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.taskId', $task->id)
            ->assertJsonPath('data.plannedTime', 2)
            ->assertJsonPath('data.actualTimeChoice', 2.5)
            ->assertJsonPath('data.wasTimeAsPlanned', 'over');
        $this->assertDatabaseHas('notes', [
            'client_id' => $client->id,
            'task_id' => $task->id,
            'planned_time' => 2,
            'actual_time_choice' => 2.5,
            'was_time_as_planned' => 'over',
        ]);
    }

    public function test_notes_are_scoped_to_the_authenticated_clients(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $ownerClient = Client::factory()->create(['user_id' => $owner->id]);
        $otherClient = Client::factory()->create(['user_id' => $other->id]);
        Note::create(['client_id' => $ownerClient->id, 'note_text' => 'Private']);
        Note::create(['client_id' => $otherClient->id, 'note_text' => 'Also private']);

        Sanctum::actingAs($owner);
        $this->getJson("/api/v1/notes?client_id={$ownerClient->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->getJson("/api/v1/notes?client_id={$otherClient->id}")
            ->assertNotFound();
    }

    public function test_notebook_lists_only_owned_notes_in_pages_of_ten(): void
    {
        $this->seed(StatusLookupSeeder::class);
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $ownerClient = Client::factory()->create(['user_id' => $owner->id]);
        $otherClient = Client::factory()->create(['user_id' => $other->id]);

        for ($index = 0; $index < 11; $index++) {
            Note::create([
                'client_id' => $ownerClient->id,
                'note_text' => "Owner note {$index}",
            ]);
        }
        Note::create(['client_id' => $otherClient->id, 'note_text' => 'Private']);

        Sanctum::actingAs($owner);
        $this->getJson('/api/v1/notes')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.last_page', 2);
        $this->getJson('/api/v1/notes?page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }
}
