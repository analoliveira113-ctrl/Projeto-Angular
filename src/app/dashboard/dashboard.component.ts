import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

interface Transaction {
  id: number;
  date: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  account: string;
  tags: string[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss']
})
export class DashboardComponent {
  readonly categories = [
    'Salário',
    'Freelance',
    'Moradia',
    'Alimentação',
    'Transporte',
    'Lazer',
    'Educação',
    'Saúde',
    'Outros'
  ];

  readonly transactionTypes = [
    { value: 'income', label: 'Receita' },
    { value: 'expense', label: 'Despesa' }
  ] as const;

  readonly math = Math;

  readonly transactions = signal<Transaction[]>([
    {
      id: 1,
      date: this.getDateString(-1),
      type: 'income',
      category: 'Salário',
      amount: 7800,
      description: 'Salário mensal do trabalho principal',
      account: 'Conta corrente',
      tags: ['recebido', 'fixo']
    },
    {
      id: 2,
      date: this.getDateString(-3),
      type: 'expense',
      category: 'Moradia',
      amount: 2200,
      description: 'Aluguel e condomínio',
      account: 'Conta corrente',
      tags: ['local', 'fixo']
    },
    {
      id: 3,
      date: this.getDateString(-5),
      type: 'expense',
      category: 'Alimentação',
      amount: 860,
      description: 'Compras de supermercado e restaurante',
      account: 'Cartão de crédito',
      tags: ['alimentação', 'cartão']
    },
    {
      id: 4,
      date: this.getDateString(-8),
      type: 'expense',
      category: 'Transporte',
      amount: 410,
      description: 'Combustível e Uber',
      account: 'Cartão de crédito',
      tags: ['viagem', 'mobilidade']
    },
    {
      id: 5,
      date: this.getDateString(-10),
      type: 'income',
      category: 'Freelance',
      amount: 3200,
      description: 'Projeto extra de design',
      account: 'Conta poupança',
      tags: ['extra', 'projeto']
    }
  ]);

  readonly totalIncome = computed(() =>
    this.transactions()
      .filter((transaction) => transaction.type === 'income')
      .reduce((sum, transaction) => sum + transaction.amount, 0)
  );

  readonly totalExpense = computed(() =>
    this.transactions()
      .filter((transaction) => transaction.type === 'expense')
      .reduce((sum, transaction) => sum + transaction.amount, 0)
  );

  readonly balance = computed(() => this.totalIncome() - this.totalExpense());

  readonly categoryCards = computed(() => {
    const totals = new Map<string, number>();
    for (const transaction of this.transactions()) {
      const total = totals.get(transaction.category) ?? 0;
      totals.set(transaction.category, total + transaction.amount);
    }

    const maxTotal = Math.max(...totals.values(), 1);
    return Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([category, amount]) => ({
        category,
        amount,
        share: Math.round((amount / maxTotal) * 100)
      }));
  });

  readonly chartData = computed(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      return {
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        label: date.toLocaleString('pt-BR', { month: 'short' })
      };
    });

    return months.map((month) => {
      const monthTransactions = this.transactions().filter((transaction) =>
        transaction.date.startsWith(month.key)
      );

      return {
        label: month.label,
        income: monthTransactions
          .filter((transaction) => transaction.type === 'income')
          .reduce((sum, transaction) => sum + transaction.amount, 0),
        expense: monthTransactions
          .filter((transaction) => transaction.type === 'expense')
          .reduce((sum, transaction) => sum + transaction.amount, 0)
      };
    });
  });

  readonly form: FormGroup;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      transactionType: ['expense', Validators.required],
      category: ['Alimentação', Validators.required],
      amount: ['', [Validators.required, Validators.min(0.01)]],
      date: [this.getDateString(0), Validators.required],
      description: ['', [Validators.required, Validators.minLength(5)]],
      account: ['Conta corrente', Validators.required],
      tags: this.fb.array([this.fb.control<string>('')]),
      details: this.fb.group({
        recurring: [false],
        note: ['']
      })
    });
  }

  get tags() {
    return this.form.get('tags') as FormArray<FormControl<string | null>>;
  }

  addTag() {
    this.tags.push(this.fb.control<string>(''));
  }

  removeTag(index: number) {
    this.tags.removeAt(index);
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.value;
    const tags = value.tags
      .map((tag: string) => tag?.trim())
      .filter((tag: string) => Boolean(tag));

    this.transactions.update((current) => [
      {
        id: Date.now(),
        date: value.date,
        type: value.transactionType,
        category: value.category,
        amount: Number(value.amount),
        description: value.description,
        account: value.account,
        tags
      },
      ...current
    ]);

    this.resetForm();
  }

  private resetForm() {
    this.form.reset({
      transactionType: 'expense',
      category: 'Alimentação',
      amount: '',
      date: this.getDateString(0),
      description: '',
      account: 'Conta corrente',
      details: { recurring: false, note: '' }
    });

    this.tags.clear();
    this.addTag();
  }

  trackById(_: number, transaction: Transaction) {
    return transaction.id;
  }

  private getDateString(offsetDays: number): string {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return date.toISOString().slice(0, 10);
  }
}
