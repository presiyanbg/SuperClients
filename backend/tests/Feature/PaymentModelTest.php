<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Task;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_belongs_to_client_and_task_and_is_user_scoped(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $client = Client::factory()->create(['user_id' => $owner->id]);
        $task = Task::factory()->create(['client_id' => $client->id]);

        $payment = Payment::create([
            'client_id' => $client->id,
            'task_id' => $task->id,
            'label' => 'Deposit',
            'amount' => 250.50,
            'date' => '2026-09-08',
            'paid' => true,
        ]);

        $this->assertSame($client->id, $payment->client->id);
        $this->assertSame($task->id, $payment->task->id);
        $this->assertTrue($payment->paid);

        Sanctum::actingAs($other);
        $this->assertNull(Payment::find($payment->id));

        Sanctum::actingAs($owner);
        $this->assertSame($payment->id, Payment::find($payment->id)->id);
    }
}
