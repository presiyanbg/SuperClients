<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\Task;
use App\Models\Note;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ArchiveApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_list_filter_archive_restore_and_permanently_delete_records(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $client = Client::factory()->create(['user_id' => $user->id, 'name' => 'Archive Client']);
        $task = Task::factory()->create([
            'client_id' => $client->id,
            'title' => 'Archive Task',
            'hour' => 9,
        ]);
        $expense = Expense::factory()->create(['user_id' => $user->id, 'client_id' => $client->id, 'label' => 'Archive Expense']);
        $payment = Payment::create([
            'user_id' => $user->id,
            'client_id' => $client->id,
            'label' => 'Archive Payment',
            'amount' => 100,
        ]);

        $this->getJson('/api/v1/archive/records?entity_types[]=task&search=Archive+Task&include_active=1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $task->id)
            ->assertJsonPath('data.0.status', 'active')
            ->assertJsonPath('meta.total', 1);

        $this->postJson('/api/v1/archive/records', [
            'entity_type' => 'client',
            'ids' => [$client->id],
        ])->assertOk()->assertJsonPath('affected', 1);

        foreach ([
            ['tasks_main', $task->id],
            ['expenses', $expense->id],
            ['payments', $payment->id],
        ] as [$table, $id]) {
            $this->assertDatabaseMissing($table, ['id' => $id, 'archived_at' => null]);
        }

        $this->getJson('/api/v1/archive/records?entity_types[]=task')
            ->assertOk()
            ->assertJsonPath('data.0.id', $task->id)
            ->assertJsonPath('data.0.status', 'archived');

        $this->getJson('/api/v1/archive/records/client/'.$client->id)
            ->assertOk()
            ->assertJsonPath('data.entityType', 'client')
            ->assertJsonPath('data.archiveStatus', 'archived')
            ->assertJsonPath('data.record.name', 'Archive Client')
            ->assertJsonPath('data.record.email', $client->email)
            ->assertJsonStructure(['data' => ['record' => ['archivedAt']]]);

        $this->postJson('/api/v1/archive/records/restore', [
            'entity_type' => 'client',
            'ids' => [$client->id],
        ])->assertOk()->assertJsonPath('affected', 1);

        foreach ([
            ['tasks_main', $task->id],
            ['expenses', $expense->id],
            ['payments', $payment->id],
        ] as [$table, $id]) {
            $this->assertDatabaseHas($table, ['id' => $id, 'archived_at' => null]);
        }

        $this->postJson('/api/v1/archive/records', [
            'entity_type' => 'task',
            'ids' => [$task->id],
        ])->assertOk()->assertJsonPath('affected', 1);

        $this->assertDatabaseHas('tasks_main', ['id' => $task->id]);
        $this->assertDatabaseMissing('tasks_main', ['id' => $task->id, 'archived_at' => null]);
        $this->getJson('/api/v1/tasks')->assertOk()->assertJsonMissing(['id' => $task->id]);

        $this->getJson('/api/v1/archive/records?entity_types[]=task&archived_from='.now()->toDateString())
            ->assertOk()
            ->assertJsonPath('data.0.id', $task->id)
            ->assertJsonPath('data.0.status', 'archived');

        $this->postJson('/api/v1/archive/records/restore', [
            'entity_type' => 'task',
            'ids' => [$task->id],
        ])->assertOk()->assertJsonPath('affected', 1);

        $this->assertDatabaseHas('tasks_main', [
            'id' => $task->id,
            'archived_at' => null,
            'hour' => null,
        ]);

        $this->deleteJson('/api/v1/archive/records', [
            'entity_type' => 'expense',
            'ids' => [$expense->id],
        ])->assertUnprocessable()->assertJsonValidationErrors('confirmed');

        $this->deleteJson('/api/v1/archive/records', [
            'entity_type' => 'expense',
            'ids' => [$expense->id],
            'confirmed' => true,
        ])->assertOk()->assertJsonPath('affected', 1);
        $this->assertDatabaseMissing('expenses', ['id' => $expense->id]);

        $this->assertDatabaseHas('clients', ['id' => $client->id]);
        $this->assertDatabaseHas('payments', ['id' => $payment->id]);
    }

    public function test_archive_records_are_scoped_to_the_authenticated_owner(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $ownerClient = Client::factory()->create(['user_id' => $owner->id]);
        $otherClient = Client::factory()->create(['user_id' => $other->id, 'name' => 'Other tenant client']);
        $otherTask = Task::factory()->create(['client_id' => $otherClient->id]);

        Sanctum::actingAs($owner);

        $this->getJson('/api/v1/archive/records')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonMissing(['id' => $otherClient->id])
            ->assertJsonMissing(['id' => $otherTask->id]);

        $this->getJson('/api/v1/archive/records?include_active=1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $ownerClient->id)
            ->assertJsonMissing(['id' => $otherClient->id])
            ->assertJsonMissing(['id' => $otherTask->id]);

        $this->postJson('/api/v1/archive/records', [
            'entity_type' => 'client',
            'ids' => [$otherClient->id],
        ])->assertNotFound();

        $this->getJson('/api/v1/archive/records/client/'.$otherClient->id)
            ->assertNotFound();

        $this->getJson('/api/v1/archive/records?owner_id='.$other->id)
            ->assertOk()
            ->assertJsonPath('data', []);

        $this->assertDatabaseHas('clients', ['id' => $ownerClient->id, 'archived_at' => null]);
        $this->assertDatabaseHas('clients', ['id' => $otherClient->id, 'archived_at' => null]);
    }

    public function test_permanently_deleting_a_client_removes_all_of_its_archived_data(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $client = Client::factory()->create(['user_id' => $user->id]);
        $task = Task::factory()->create(['client_id' => $client->id]);
        $expense = Expense::factory()->create(['user_id' => $user->id, 'client_id' => $client->id, 'task_id' => $task->id]);
        $payment = Payment::create([
            'user_id' => $user->id,
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Delete payment',
            'amount' => 100,
        ]);
        $note = Note::create(['client_id' => $client->id, 'task_id' => $task->id, 'note_text' => 'Remove me']);

        $this->postJson('/api/v1/archive/records', [
            'entity_type' => 'client',
            'ids' => [$client->id],
        ])->assertOk();

        $this->deleteJson('/api/v1/archive/records', [
            'entity_type' => 'client',
            'ids' => [$client->id],
            'confirmed' => true,
        ])->assertOk()->assertJsonPath('affected', 1);

        foreach ([
            ['clients', $client->id],
            ['tasks_main', $task->id],
            ['expenses', $expense->id],
            ['payments', $payment->id],
            ['notes', $note->id],
        ] as [$table, $id]) {
            $this->assertDatabaseMissing($table, ['id' => $id]);
        }
    }
}
